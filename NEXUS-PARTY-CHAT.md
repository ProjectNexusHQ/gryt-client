# Gryt for Nexus OS Party Chat

This AGPL-3.0 fork starts from the client in Gryt v1.16.7. Its `?embed=nexus-os` mode removes the standalone app banners, uses the active Nexus OS palette and light or dark appearance and optionally opens the configured team server. Ordinary Gryt client sessions keep their original layout.

Build the web client with `corepack yarn@1.22.22 install --frozen-lockfile` and `corepack yarn@1.22.22 vite build`. Set `VITE_GRYT_NOS_SERVER` before building or add `GRYT_NOS_SERVER` to the deployed `config.js` to select the team server. The value is a Gryt server address such as `chat.example.org`, without an invite code. Gryt handles identity and invite checks within the embedded client.

Serve the built client on a separate HTTPS origin. Configure its `frame-ancestors` policy with the approved Nexus OS web origins and configure Gryt's `CORS_ORIGIN` with the client origin. Deploy the signaling and media services from the same Gryt release. Make the corresponding fork source available to users alongside the deployed build.

[Upstream Gryt](https://github.com/Gryt-chat/gryt) · [Gryt hosting docs](https://docs.gryt.chat/docs/host) · [License](LICENSE)
