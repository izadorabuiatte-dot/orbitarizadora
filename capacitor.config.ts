import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  // PROVISÓRIO: pode mudar antes do primeiro envio às lojas.
  // Depois de publicar, trocar o appId exige uma ficha nova nas lojas.
  appId: "com.orbita.app",
  appName: "Órbita",
  webDir: "dist",
  backgroundColor: "#171133",
  android: {
    allowMixedContent: false,
  },
  server: {
    androidScheme: "https",
  },
};

export default config;
