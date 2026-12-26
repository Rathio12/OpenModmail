# Scaling

OpenModmail has three parts with different scaling rules.

| Part      | How many  | Why                                                                                             |
| --------- | --------- | ----------------------------------------------------------------------------------------------- |
| API       | 1 to many | Stateless. Sessions are stored in PostgreSQL; rate limits and realtime events go through Redis. |
| Dashboard | 1 to many | Static files behind nginx.                                                                      |
| Bot       | 1         | Discord allows one gateway connection per bot. One process handles a single server well.        |

**Settings > Deployment** in the dashboard builds the files below for your domain and replica count. It only generates text; it does not change your server.

## Docker Compose

Run several API replicas behind the dashboard's nginx:

```bash
docker compose -f docker-compose.yml -f docker-compose.scale.yml up -d --build
```

Set `API_REPLICAS` in `.env` (default 3). The dashboard container resolves the `api` name on every request, so nginx spreads requests over all running replicas and notices replicas that start or stop. To change the count later, edit `API_REPLICAS` and run the same command again.

Uploaded files live in a volume that every API replica mounts, so they work across replicas on one machine. For several machines, use Kubernetes with a shared volume (below).

## Kubernetes

The manifests in `infrastructure/kubernetes/base` already run the API with a HorizontalPodAutoscaler (2 to 8 replicas, scaling on CPU and memory) and the dashboard with its own (2 to 6). The API pods share uploads through a ReadWriteMany volume. See [Kubernetes](kubernetes.md).

To change the host, the replica range or the proxy count without editing the base, create an overlay. The generator writes it for you:

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
  - ../../base
patches:
  - target: { kind: ConfigMap, name: openmodmail-config }
    patch: |-
      - op: replace
        path: /data/APP_URL
        value: https://support.example.org
  # more patches for the ingress hosts and the API autoscaler follow
```

Apply it with `kubectl apply -k <overlay folder>`.

## Realtime updates across replicas

The dashboard connects to the API with a WebSocket only, so a replica never needs the same browser to come back to it. Events that one replica publishes reach the browsers connected to every other replica through Redis.

## Running on a subdomain

Set `APP_URL` to the public address, for example `https://support.example.org`. The API, the dashboard and the sign-in cookies all use that host. If a proxy or CDN sits in front, set `TRUST_PROXY` to the number of proxies so rate limits see the real client address.

## What is not scaled

The bot. Starting a second bot process with the same token makes both fight over the Discord connection and thread messages can be handled twice. Keep the bot at one replica.
