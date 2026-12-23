# Managing Microfrontends Security

> Source: [Vercel Docs — Managing microfrontends security](https://vercel.com/docs/microfrontends/managing-microfrontends/security)

How [Deployment Protection](https://vercel.com/docs/deployment-protection) and [Vercel Firewall](https://vercel.com/docs/vercel-firewall) apply to each microfrontend application.

## Deployment Protection and microfrontends

Every domain in the group uses [microfrontends routing](https://vercel.com/docs/microfrontends/routing#domains-that-use-microfrontends-routing), including a child application's production domains, branch URLs, and deployment URLs, so protection for the microfrontend experience as a whole is determined by the **default application**:

- Requests to **every path**, including paths served by a child application and requests to a child application's domain, are verified **only** by the **default application's** Deployment Protection.
- Exception: a child application with **Microfrontends Routing** disabled (Settings → Microfrontends) serves every path itself, and its domains are verified **only** by that **child application's** Deployment Protection and WAF.

This applies to [Vercel Authentication](https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication), [Password Protection](https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/password-protection), [Trusted IPs](https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/trusted-ips), and [OPTIONS Allowlist](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/options-allowlist). For [Protection Bypass for Automation](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation), child-app paths accept the secrets of both the default and the child application; default-app paths accept only the default application's secrets.

### Recommended configuration

- **Default app**: its Deployment Protection controls the whole microfrontend; e.g. use [Standard Protection](https://vercel.com/docs/deployment-protection) so end users can access production domains while preview deployments stay protected.

This works because Vercel routes to child apps within a single request at the network layer (see [Routing](https://vercel.com/docs/microfrontends/routing)) — not a rewrite that issues a separate request to the child's URL. A child app's Deployment Protection settings therefore don't restrict access to its paths.

### Passport

Passport is configured only on the **default application**; its configuration protects every path on every domain in the group. Child applications cannot have an independent [Passport](https://vercel.com/docs/passport) connection while they belong to the group — remove a child from the group first to configure Passport on it directly. Domains of a child application with Microfrontends Routing disabled don't use the default application's Passport configuration and need another Deployment Protection method. The default application handles the `/.well-known/vercel/passport/callback` request before application routing, so neither application needs to implement the callback path.

## Vercel Firewall and microfrontends

- The [platform-wide firewall](https://vercel.com/docs/vercel-firewall#platform-wide-firewall) is applied to all requests.
- The customizable [Web Application Firewall (WAF)](https://vercel.com/docs/vercel-firewall/vercel-waf) of both the default application and the relevant child application is applied to a request:
  - Requests to any domain in the group are verified by the **default application's** WAF; requests to child paths are **additionally** verified by the **child application's** WAF.
  - Requests to default-app paths are verified **only** by the **default application's** WAF, even on a child application's domain.

This covers the entire [Vercel WAF](https://vercel.com/docs/vercel-firewall/vercel-waf), including [Custom Rules](https://vercel.com/docs/vercel-firewall/vercel-waf/custom-rules), [IP Blocking](https://vercel.com/docs/vercel-firewall/vercel-waf/ip-blocking), [WAF Managed Rulesets](https://vercel.com/docs/vercel-firewall/vercel-waf/managed-rulesets), and [Attack Mode](https://vercel.com/docs/vercel-firewall/attack-mode), except when a child app turns off **Default App Managed Rules** (child app Settings → Microfrontends): then the default application's WAF Managed Rulesets no longer check that child's paths, while the default app's Custom Rules, IP Blocking, and Attack Mode, plus the child's entire WAF, still do.

### Managing the WAF

- A rule that applies to **all** requests to a microfrontend → use the **default application's** WAF.
- A rule that applies **only** to a child application's paths → use the **child project's** WAF.
