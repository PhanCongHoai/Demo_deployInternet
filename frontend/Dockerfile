# ===== BUILD STAGE =====
FROM node:20-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# ===== RUN STAGE =====
FROM nginx:alpine

# ✅ Copy build CRA
COPY --from=build /app/build /usr/share/nginx/html

# ✅ QUAN TRỌNG: đưa nginx.conf vào đúng chỗ Nginx đọc
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
