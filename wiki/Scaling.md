# Scaling

- Several API replicas run behind the dashboard's nginx with `docker-compose.scale.yml`. Realtime events pass through Redis, so every replica reaches every connected browser.
- The bot is a single instance because it holds one gateway connection.
- Settings > Deployment generates the environment lines and a Kustomize overlay for your domain and replica count.

Full guide: [Scaling](https://github.com/Rathio12/OpenModmail/blob/main/docs/installation/scaling.md).
