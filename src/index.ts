import type { Config, Field } from "payload";
import React from "react";

import WorkOSButton from "./WorkOSButton";
import WorkOSButtonSimple from "./WorkOSButtonSimple";
import type { WorkOSPluginOptions } from "./types";

export { WorkOSButton, WorkOSPluginOptions };

// Detect client side
const CLIENTSIDE = typeof window !== "undefined";

/**
 * WorkOS OAuth Plugin for Payload CMS Admin Login
 * Adds Google OAuth button to the admin login page
 */
export const workosOAuthPlugin =
  (options: WorkOSPluginOptions) =>
  (incoming: Config): Config => {
    return CLIENTSIDE
      ? workosOAuthPluginClient(incoming, options)
      : workosOAuthPluginServer(incoming, options);
  };

function workosOAuthPluginClient(
  incoming: Config,
  options: WorkOSPluginOptions,
): Config {
  const authorizePath = options.authorizePath || "/workos-oauth/authorize";
  const buttonLabel = options.buttonLabel || "Sign in with Google";

  // If hideDefaultLogin is enabled, use simple button and add CSS to hide the form
  if (options.hideDefaultLogin) {
    const buttonComponent = options.components?.Button ?? WorkOSButtonSimple;

    // Create wrapper components that will be used as CustomComponents
    const ButtonComponent: React.FC = () =>
      React.createElement(buttonComponent, {
        authorizePath,
        buttonLabel,
      });

    const StyleComponent: React.FC = () =>
      React.createElement("style", {
        children: `
          /* Hide the default login form when hideDefaultLogin is enabled */
          .template-default form,
          .template-default .form-submit {
            display: none !important;
          }
        `,
      });

    return {
      ...incoming,
      admin: {
        ...incoming.admin,
        components: {
          ...incoming.admin?.components,
          beforeLogin: (incoming.admin?.components?.beforeLogin || []).concat(
            ButtonComponent as any,
          ),
          afterLogin: (incoming.admin?.components?.afterLogin || []).concat(
            StyleComponent as any,
          ),
        },
      },
    };
  }

  // Otherwise, just add the button before the login form
  const button = options.components?.Button ?? WorkOSButton;

  if (!button) {
    return incoming;
  }

  // Create wrapper component
  const ButtonComponent: React.FC = () =>
    React.createElement(button, {
      authorizePath,
      buttonLabel,
    });

  return {
    ...incoming,
    admin: {
      ...incoming.admin,
      components: {
        ...incoming.admin?.components,
        beforeLogin: (incoming.admin?.components?.beforeLogin || []).concat(
          ButtonComponent as any,
        ),
      },
    },
  };
}

function workosOAuthPluginServer(
  incoming: Config,
  options: WorkOSPluginOptions,
): Config {
  const callbackPath =
    options.callbackPath ||
    (options.callbackURL && new URL(options.callbackURL).pathname) ||
    "/workos-oauth/callback";
  const authorizePath = options.authorizePath ?? "/workos-oauth/authorize";

  if (!options.clientID || !options.clientSecret) {
    console.warn("No WorkOS client ID or API key provided, OAuth disabled");
  }

  return {
    ...incoming,
    admin: {
      ...incoming.admin,
    },
    endpoints: (incoming.endpoints || []).concat([
      {
        path: authorizePath,
        method: "get",
        handler: async (_req: any) => {
          // Import server-only modules dynamically
          const { WorkOS } = await import("@workos-inc/node");

          // Redirect to WorkOS authorization URL with Google OAuth provider
          const workos = new WorkOS(options.clientSecret);
          const authorizationUrl = workos.sso.getAuthorizationUrl({
            clientId: options.clientID,
            redirectUri: options.callbackURL,
            provider: "GoogleOAuth",
          });

          return Response.redirect(authorizationUrl);
        },
      },
      {
        path: callbackPath,
        method: "get",
        async handler(req: any) {
          // Import server-only modules dynamically
          const { WorkOS } = await import("@workos-inc/node");
          const jwt = await import("jsonwebtoken");

          console.log("WorkOS OAuth callback hit!");
          console.log("Query params:", req.searchParams);

          const code = req.searchParams.get("code");
          const error = req.searchParams.get("error");

          if (error) {
            req.payload.logger.error("WorkOS OAuth error:", error);
            return Response.redirect(
              new URL("/admin/login?error=auth_failed", req.url).toString(),
            );
          }

          if (!code) {
            return Response.redirect(
              new URL("/admin/login?error=no_code", req.url).toString(),
            );
          }

          try {
            // Exchange code for profile using WorkOS SDK
            const workos = new WorkOS(options.clientSecret);
            const result = await workos.sso.getProfileAndToken({
              code: code as string,
              clientId: options.clientID,
            });

            const profile = result.profile;
            console.log("WorkOS profile:", profile);

            // Find existing admin user by email
            const users = await req.payload.find({
              collection: "users",
              where: {
                email: { equals: profile.email.toLowerCase() },
                role: { equals: "admin" },
              },
              showHiddenFields: true,
            });

            console.log("Found users:", users.docs?.length);

            if (!users.docs || !users.docs.length) {
              req.payload.logger.error(
                "User not found or not authorized as admin",
              );
              return Response.redirect(
                new URL("/admin/login?error=unauthorized", req.url).toString(),
              );
            }

            const user = users.docs[0];
            console.log("User found:", user.email, "ID:", user.id);

            // Update authType if not set
            if (!user.authType) {
              await req.payload.update({
                collection: "users",
                id: user.id,
                data: { authType: "google" },
                showHiddenFields: true,
              });
            }

            // Generate JWT
            const collectionConfig = req.payload.collections["users"].config;
            const userForJWT = JSON.parse(JSON.stringify(user));

            // Helper function to check if field affects data
            const fieldAffectsData = (field: any): boolean => {
              return (
                "name" in field &&
                field.name &&
                field.type !== "ui" &&
                field.type !== "tabs" &&
                field.type !== "row" &&
                field.type !== "collapsible"
              );
            };

            // Helper function to check if field has subfields
            const fieldHasSubFields = (field: any): boolean => {
              return (
                "fields" in field &&
                Array.isArray(field.fields) &&
                field.fields.length > 0
              );
            };

            // Decide which user fields to include in the JWT
            const fieldsToSign = collectionConfig.fields.reduce(
              (signedFields: any, field: any) => {
                const result = {
                  ...signedFields,
                };

                if (!fieldAffectsData(field) && fieldHasSubFields(field)) {
                  field.fields.forEach((subField: Field) => {
                    if (
                      fieldAffectsData(subField) &&
                      "saveToJWT" in subField &&
                      subField.saveToJWT &&
                      "name" in subField
                    ) {
                      result[subField.name] = userForJWT[subField.name];
                    }
                  });
                }

                if (
                  fieldAffectsData(field) &&
                  "saveToJWT" in field &&
                  field.saveToJWT
                ) {
                  result[field.name] = userForJWT[field.name];
                }

                return result;
              },
              {
                email: userForJWT.email,
                id: userForJWT.id,
                collection: collectionConfig.slug,
              } as any,
            );

            // Sign the JWT
            console.log("Fields to sign:", fieldsToSign);
            const token = jwt.sign(fieldsToSign, req.payload.secret, {
              expiresIn: collectionConfig.auth.tokenExpiration,
            });
            console.log("JWT token generated:", token.substring(0, 50) + "...");

            // Set cookie
            const cookieName = `${req.payload.config.cookiePrefix}-token`;
            console.log("Setting cookie:", cookieName);

            // Helper function to calculate cookie expiration
            const getCookieExpiration = (tokenExpiration: number): Date => {
              return new Date(Date.now() + tokenExpiration * 1000);
            };

            const cookieOptions: any = {
              path: "/",
              httpOnly: true,
              expires: getCookieExpiration(
                collectionConfig.auth.tokenExpiration,
              ),
            };

            // Add optional cookie settings if they exist
            if (collectionConfig.auth.cookies) {
              if (collectionConfig.auth.cookies.secure !== undefined) {
                cookieOptions.secure = collectionConfig.auth.cookies.secure;
              }
              if (collectionConfig.auth.cookies.sameSite) {
                cookieOptions.sameSite = collectionConfig.auth.cookies.sameSite;
              }
              if (collectionConfig.auth.cookies.domain) {
                cookieOptions.domain = collectionConfig.auth.cookies.domain;
              }
            }

            console.log("Cookie options:", cookieOptions);

            // Build cookie string
            let cookieString = `${cookieName}=${token}; Path=${cookieOptions.path}`;
            if (cookieOptions.httpOnly) {
              cookieString += "; HttpOnly";
            }
            if (cookieOptions.secure) {
              cookieString += "; Secure";
            }
            if (cookieOptions.sameSite) {
              cookieString += `; SameSite=${cookieOptions.sameSite}`;
            }
            if (cookieOptions.domain) {
              cookieString += `; Domain=${cookieOptions.domain}`;
            }
            if (cookieOptions.expires) {
              cookieString += `; Expires=${cookieOptions.expires.toUTCString()}`;
            }

            console.log("Redirecting to admin dashboard");
            // Redirect to admin dashboard with cookie
            const redirectUrl = new URL(
              options.successRedirect || "/admin",
              req.url,
            ).toString();
            return new Response(null, {
              status: 302,
              headers: {
                Location: redirectUrl,
                "Set-Cookie": cookieString,
              },
            });
          } catch (error: any) {
            console.error("WorkOS OAuth callback error:", error);
            req.payload.logger.error("WorkOS OAuth callback error:", error);
            return Response.redirect(
              new URL("/admin/login?error=auth_failed", req.url).toString(),
            );
          }
        },
      },
    ]),
  };
}
