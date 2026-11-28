import './style.css';
import { applyTheme, followSystemTheme } from './theme';
import { startApp } from './ui/app';
import { startPartsDemo } from './ui/parts-demo';

const root = document.getElementById('app');
if (root) {
  if (new URLSearchParams(location.search).has('parts')) {
    applyTheme();
    followSystemTheme();
    startPartsDemo(root);
  } else {
    startApp(root);
  }
}
