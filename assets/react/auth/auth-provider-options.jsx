import { Fragment } from "react";
import { signInProviders } from "./auth-providers.js";

export function SignInButtons({ disabled, onSignIn }) {
  return signInProviders.map((provider) => (
    <Fragment key={provider.id}>
      <button type="button" className="ubtn" disabled={disabled}
        onClick={() => onSignIn(provider)}>
        Sign in with {provider.name}
      </button>{" "}
    </Fragment>
  ));
}
