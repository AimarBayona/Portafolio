import { createApp } from "vue";
import "./styles/app.css";
import App from "./App.vue";
import { createHostPlugin } from "./host/host";

createApp(App).use(createHostPlugin()).mount("#app");
