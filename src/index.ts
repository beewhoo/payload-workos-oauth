import { Config } from "payload/config";
import type { Field } from "payload/types";
import { createElement } from "react";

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
  options: WorkOSPluginOptions
): Config {
  const authorizePath = options.authorizePath || "/workos-oauth/authorize";
  const buttonLabel = options.buttonLabel || "Sign in with Google";

  // If hideDefaultLogin is enabled, use simple button and add CSS to hide the form
  if (options.hideDefaultLogin) {
    const buttonComponent = options.components?.Button ?? WorkOSButtonSimple;
    return {
      ...incoming,
      admin: {
        ...incoming.admin,
        components: {
          ...incoming.admin?.components,
          beforeLogin: (incoming.admin?.components?.beforeLogin || []).concat(
            () =>
              createElement(buttonComponent, {
                authorizePath,
                buttonLabel,
              })
          ),
          afterLogin: (incoming.admin?.components?.afterLogin || []).concat(
            () =>
              createElement("style", {
                children: `
                  /* Hide the default login form when hideDefaultLogin is enabled */
                  .template-default form,
                  .template-default .form-submit {
                    display: none !important;
                  }
                `,
              })
          ),
        },
      },
    };
  }

  // Otherwise, just add the button before the login form
  const button = options.components?.Button ?? WorkOSButton;
  return button
    ? {
        ...incoming,
        admin: {
          ...incoming.admin,
          components: {
            ...incoming.admin?.components,
            beforeLogin: (incoming.admin?.components?.beforeLogin || []).concat(
              () =>
                createElement(button, {
                  authorizePath,
                  buttonLabel,
                })
            ),
          },
        },
      }
    : incoming;
}

function workosOAuthPluginServer(
  incoming: Config,
  options: WorkOSPluginOptions
): Config {
  // Import server-only modules
  const { WorkOS } = require("@workos-inc/node");
  const jwt = require("jsonwebtoken");
  const getCookieExpiration =
    require("payload/dist/utilities/getCookieExpiration").default;
  const {
    fieldAffectsData,
    fieldHasSubFields,
  } = require("payload/dist/fields/config/types");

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
      webpack: (webpackConfig) => {
        const config =
          incoming.admin?.webpack?.(webpackConfig) || webpackConfig;

        return {
          ...config,
          resolve: {
            ...config.resolve,
            alias: {
              ...config.resolve?.alias,
              "@workos-inc/node": false,
              jsonwebtoken: false,
            },
            fallback: {
              ...config.resolve?.fallback,
              crypto: false,
              https: false,
              http: false,
              stream: false,
              url: false,
              zlib: false,
              buffer: false,
              fs: false,
              path: false,
            },
          },
        };
      },
    },
    endpoints: (incoming.endpoints || []).concat([
      {
        path: authorizePath,
        method: "get",
        root: true,
        handler: async (_req, res) => {
          // Redirect to WorkOS authorization URL with Google OAuth provider
          const workos = new WorkOS(options.clientSecret);
          const authorizationUrl = workos.sso.getAuthorizationUrl({
            clientId: options.clientID,
            redirectUri: options.callbackURL,
            provider: "GoogleOAuth",
          });

          res.redirect(authorizationUrl);
        },
      },
      {
        path: callbackPath,
        method: "get",
        root: true,
        async handler(req, res) {
          console.log("WorkOS OAuth callback hit!");
          console.log("Query params:", req.query);

          const { code, error } = req.query;

          if (error) {
            req.payload.logger.error("WorkOS OAuth error:", error);
            return res.redirect("/admin/login?error=auth_failed");
          }

          if (!code) {
            return res.redirect("/admin/login?error=no_code");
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
                "User not found or not authorized as admin"
              );
              return res.redirect("/admin/login?error=unauthorized");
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

            // Decide which user fields to include in the JWT
            const fieldsToSign = collectionConfig.fields.reduce(
              (signedFields, field: any) => {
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
              } as any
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

            const cookieOptions: any = {
              path: "/",
              httpOnly: true,
              expires: getCookieExpiration(
                collectionConfig.auth.tokenExpiration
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
            res.cookie(cookieName, token, cookieOptions);

            console.log("Redirecting to admin dashboard");
            // Redirect to admin dashboard
            return res.redirect(options.successRedirect || "/admin");
          } catch (error: any) {
            console.error("WorkOS OAuth callback error:", error);
            req.payload.logger.error("WorkOS OAuth callback error:", error);
            return res.redirect("/admin/login?error=auth_failed");
          }
        },
      },
    ]),
  };
}
