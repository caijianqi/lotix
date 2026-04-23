import { createApp } from 'vue';
import { createPinia } from 'pinia';
import router from './router';
import App from './App.vue';

// TailwindCSS
import './styles/main.css';

// Vant 样式
import 'vant/lib/index.css';

// 按需引入 Vant 组件
import {
  Button,
  Cell,
  CellGroup,
  Field,
  Form,
  NumberKeyboard,
  Picker,
  Popup,
  RadioGroup,
  Radio,
  Checkbox,
  CheckboxGroup,
  DatePicker,
  Calendar,
  Tabbar,
  TabbarItem,
  Tab,
  Tabs,
  List,
  PullRefresh,
  Empty,
  Loading,
  Toast,
  Dialog,
  ActionSheet,
  Search,
  NavBar,
  Icon,
  Divider,
  Tag,
  Badge,
  Card,
  Collapse,
  CollapseItem,
  Stepper,
  Slider,
  Switch,
} from 'vant';

// 全局错误处理
window.onerror = function(msg, _url, line, col, error) {
  const errorMsg = `[Global Error] ${msg} at ${line}:${col}`;
  console.error(errorMsg, error);
  // 如果在移动端且非本地开发，尝试弹出提示
  if (typeof window !== 'undefined' && !window.location.host.includes('1420')) {
    alert('应用启动出错: ' + errorMsg);
  }
  return false;
};

window.onunhandledrejection = function(event) {
  console.error('[Unhandled Rejection]', event.reason);
};

const app = createApp(App);
const pinia = createPinia();

// 注册 Vant 组件
app.use(pinia);
app.use(router);
app.use(Button);
app.use(Cell);
app.use(CellGroup);
app.use(Field);
app.use(Form);
app.use(NumberKeyboard);
app.use(Picker);
app.use(Popup);
app.use(RadioGroup);
app.use(Radio);
app.use(Checkbox);
app.use(CheckboxGroup);
app.use(DatePicker);
app.use(Calendar);
app.use(Tabbar);
app.use(TabbarItem);
app.use(Tab);
app.use(Tabs);
app.use(List);
app.use(PullRefresh);
app.use(Empty);
app.use(Loading);
app.use(Toast);
app.use(Dialog);
app.use(ActionSheet);
app.use(Search);
app.use(NavBar);
app.use(Icon);
app.use(Divider);
app.use(Tag);
app.use(Badge);
app.use(Card);
app.use(Collapse);
app.use(CollapseItem);
app.use(Stepper);
app.use(Slider);
app.use(Switch);

app.mount('#app');