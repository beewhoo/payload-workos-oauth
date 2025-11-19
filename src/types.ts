export interface WorkOSPluginOptions {
  /**
   * WorkOS Client ID
   */
  clientID: string;

  /**
   * WorkOS API Key (used as client secret)
   */
  clientSecret: string;

  /**
   * Callback URL for OAuth flow
   */
  callbackURL: string;

  /**
   * Path for authorization endpoint (default: /workos-oauth/authorize)
   */
  authorizePath?: string;

  /**
   * Path for callback endpoint (default: /workos-oauth/callback)
   */
  callbackPath?: string;

  /**
   * Redirect path after successful login (default: /admin)
   */
  successRedirect?: string;

  /**
   * Button label text (default: "Sign in with Google")
   */
  buttonLabel?: string;

  /**
   * Hide the default email/password login form and show only OAuth button
   * (default: false)
   */
  hideDefaultLogin?: boolean;

  /**
   * Custom button component
   */
  components?: {
    Button?: React.ComponentType<{
      authorizePath: string;
      buttonLabel: string;
    }>;
  };
}
