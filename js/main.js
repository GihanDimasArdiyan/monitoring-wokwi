import { PAGE_META } from "./config.js";
import { store } from "./store.js";
import { initMqtt, publishLedCommand } from "./mqttService.js";
import {
  initStaticLabels,
  bindUiEvents,
  renderUi,
  exportLogsToCsv,
} from "./ui.js";

function handleSelectBar(index) {
  store.setState({ selectedBarIndex: index });
}

function bootstrap() {
  initStaticLabels();

  bindUiEvents({
    onNavigate(pageName) {
      if (PAGE_META[pageName]) {
        store.setState({ page: pageName });
      }
    },
    onMetricChange(metric) {
      store.setState({ chartMetric: metric });
    },
    onToggleLed() {
      publishLedCommand(!store.getState().ledOn);
    },
    onTogglePause() {
      store.setState((prev) => ({ isPaused: !prev.isPaused }));
    },
    onClearLogs() {
      store.setState({
        logs: [],
        history: [],
        selectedBarIndex: null,
        totalSamples: 0,
      });
    },
    onSearch(query) {
      store.setState({ searchQuery: query });
    },
    onExportCsv() {
      exportLogsToCsv(store.getState().logs);
    },
  });

  const render = (state) => renderUi(state, handleSelectBar);
  store.subscribe(render);
  render(store.getState());

  initMqtt();
}

bootstrap();
