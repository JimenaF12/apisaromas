# Usa una imagen base de Node.js
FROM node:16

# Define el directorio de trabajo en el contenedor
WORKDIR /app

# Copia los archivos package.json y package-lock.json
COPY package*.json ./

# Instala las dependencias
RUN npm install

# Copia el resto del código de la aplicación
COPY . .

# Expone el puerto en el que la app va a correr
EXPOSE 3000

# Comando para iniciar la aplicación
CMD ["npm", "start"]
