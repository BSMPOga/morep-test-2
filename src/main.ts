import "./style.css";
import { createApp } from "vue";
import { FrappeUI } from "frappe-ui";
import App from "./App.vue";
import { router } from "./router";

// The Morep design has one colour mode (Light), so the app no longer follows the system's dark theme.
document.documentElement.setAttribute("data-theme", "light");

createApp(App).use(router).use(FrappeUI).mount("#app");
