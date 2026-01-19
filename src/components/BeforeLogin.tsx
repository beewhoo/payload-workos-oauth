"use client";
import React from "react";

export interface BeforeLoginProps {
  /**
   * Path to the authorization endpoint (default: /workos-oauth/authorize)
   */
  authorizePath?: string;

  /**
   * Button label text (default: "Sign in with Google")
   */
  buttonLabel?: string;

  /**
   * Whether to show the "OR" divider (default: true)
   * Set to false if you want to hide the default login form
   */
  showDivider?: boolean;
}

/**
 * WorkOS OAuth Button Component for Payload v3
 * This component should be added to your Payload config's beforeLogin array
 *
 * @example
 * ```typescript
 * admin: {
 *   components: {
 *     beforeLogin: ["payload-workos-oauth/BeforeLogin"],
 *   },
 * }
 * ```
 */
const BeforeLogin: React.FC<BeforeLoginProps> = ({
  authorizePath = "/workos-oauth/authorize",
  buttonLabel = "Sign in with Google",
  showDivider = true,
}) => {
  const handleClick = () => {
    window.location.href = authorizePath;
  };

  return (
    <div
      style={{
        marginBottom: "1.5rem",
        width: "100%",
      }}
    >
      <button
        type="button"
        onClick={handleClick}
        style={{
          width: "100%",
          padding: "0.75rem 1rem",
          backgroundColor: "#fff",
          border: "1px solid #ddd",
          borderRadius: "4px",
          fontSize: "14px",
          fontWeight: 500,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "0.5rem",
          transition: "all 0.2s ease",
          color: "black",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = "#f5f5f5";
          e.currentTarget.style.borderColor = "#ccc";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = "#fff";
          e.currentTarget.style.borderColor = "#ddd";
        }}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M17.64 9.20443C17.64 8.56625 17.5827 7.95262 17.4764 7.36353H9V10.8449H13.8436C13.635 11.9699 13.0009 12.9231 12.0477 13.5613V15.8194H14.9564C16.6582 14.2526 17.64 11.9453 17.64 9.20443Z"
            fill="#4285F4"
          />
          <path
            d="M9 18C11.43 18 13.4673 17.1941 14.9564 15.8195L12.0477 13.5613C11.2418 14.1013 10.2109 14.4204 9 14.4204C6.65591 14.4204 4.67182 12.8372 3.96409 10.71H0.957275V13.0418C2.43818 15.9831 5.48182 18 9 18Z"
            fill="#34A853"
          />
          <path
            d="M3.96409 10.71C3.78409 10.17 3.68182 9.59318 3.68182 9C3.68182 8.40682 3.78409 7.82999 3.96409 7.28999V4.95818H0.957275C0.347727 6.17318 0 7.54772 0 9C0 10.4523 0.347727 11.8268 0.957275 13.0418L3.96409 10.71Z"
            fill="#FBBC05"
          />
          <path
            d="M9 3.57955C10.3214 3.57955 11.5077 4.03364 12.4405 4.92545L15.0218 2.34409C13.4632 0.891818 11.4259 0 9 0C5.48182 0 2.43818 2.01682 0.957275 4.95818L3.96409 7.29C4.67182 5.16273 6.65591 3.57955 9 3.57955Z"
            fill="#EA4335"
          />
        </svg>
        {buttonLabel}
      </button>
      {showDivider && (
        <div
          style={{
            textAlign: "center",
            margin: "1.5rem 0",
            position: "relative",
          }}
        >
          <span
            style={{
              backgroundColor: "#fafafa",
              padding: "0 0.5rem",
              color: "#666",
              fontSize: "12px",
              position: "relative",
              zIndex: 1,
            }}
          >
            OR
          </span>
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: 0,
              right: 0,
              height: "1px",
              backgroundColor: "#ddd",
              zIndex: 0,
            }}
          />
        </div>
      )}
    </div>
  );
};

export default BeforeLogin;
