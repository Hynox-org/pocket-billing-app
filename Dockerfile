FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json ./
COPY apps/landing/package*.json apps/landing/
COPY apps/portal/package*.json apps/portal/
RUN npm run setup
COPY apps/landing/ apps/landing/
COPY apps/portal/ apps/portal/
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 DATABASE_PATH=/data/pocket-billing.sqlite
COPY package.json ./
COPY server/ server/
COPY --from=build /app/apps/landing/dist apps/landing/dist
COPY --from=build /app/apps/portal/dist apps/portal/dist
COPY --from=build /app/apps/portal/src/shared/model.js apps/portal/src/shared/model.js
COPY --from=build /app/apps/portal/src/shared/approvedPricing.js apps/portal/src/shared/approvedPricing.js
COPY --from=build /app/apps/portal/src/shared/marketPlans.js apps/portal/src/shared/marketPlans.js
COPY --from=build /app/apps/portal/src/shared/countryPhone.js apps/portal/src/shared/countryPhone.js
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME ["/data"]
EXPOSE 3000
CMD ["node","server/index.mjs"]
