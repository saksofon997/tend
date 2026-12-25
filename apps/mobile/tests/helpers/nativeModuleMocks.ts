import { mock } from "bun:test";
import { plugin } from "bun";

plugin({
  name: "binary-assets",
  setup(build) {
    build.onLoad({ filter: /\.(jpg|otf|png|ttf|webp)$/ }, ({ path }) => ({
      exports: { default: path },
      loader: "object",
    }));
  },
});

/** Shared mutable mocks so modules cached by earlier test files stay controllable. */
export const platformState = {
  OS: "android" as string,
};

export const constantsState = {
  appOwnership: "standalone" as string | null,
};

export const deviceState = {
  isDevice: true,
};

export const accessibilityState = {
  screenReader: false,
  recommendedTimeout: null as number | null,
  screenReaderListeners: new Set<(enabled: boolean) => void>(),
};

export const notificationsState = {
  cancelScheduledCalls: 0,
  permissionStatus: "granted",
  unregisterCalls: 0,
  unregisterError: null as Error | null,
};

export const storageState = { removeError: null as Error | null };

export const motionState = {
  reduceMotion: false,
  listeners: new Set<(enabled: boolean) => void>(),
  runningLoops: 0,
};

export const hardwareBackHandlers = new Set<() => boolean>();

export const windowState = { width: 360, height: 640, fontScale: 1 };
export const alertButtons: Array<{ text: string; onPress?: () => void }> = [];
export const focusEvents: Array<[unknown, string]> = [];

export const storageCalls: Array<{ key: string; value?: string; action: "set" | "remove" }> = [];

export const storedValues = new Map<string, string>();

mock.module("expo-constants", () => ({
  default: constantsState,
}));

mock.module("expo-device", () => ({
  isDevice: deviceState.isDevice,
  default: deviceState,
}));

mock.module("expo-notifications", () => ({
  AndroidImportance: { DEFAULT: 3 },
  cancelAllScheduledNotificationsAsync: async () => {
    notificationsState.cancelScheduledCalls += 1;
  },
  getDevicePushTokenAsync: async () => ({ data: "native-fcm-token-test" }),
  getPermissionsAsync: async () => ({ status: notificationsState.permissionStatus }),
  requestPermissionsAsync: async () => ({ status: notificationsState.permissionStatus }),
  setNotificationChannelAsync: async () => undefined,
  setNotificationHandler: () => undefined,
  unregisterForNotificationsAsync: async () => {
    notificationsState.unregisterCalls += 1;
    if (notificationsState.unregisterError) {
      throw notificationsState.unregisterError;
    }
  },
}));

const animation = { start: () => undefined, stop: () => undefined };

mock.module("react-native", () => ({
  AccessibilityInfo: {
    addEventListener: (_event: string, listener: (enabled: boolean) => void) => {
      const listeners =
        _event === "screenReaderChanged"
          ? accessibilityState.screenReaderListeners
          : motionState.listeners;
      listeners.add(listener);
      return { remove: () => listeners.delete(listener) };
    },
    getRecommendedTimeoutMillis: async (original: number) =>
      accessibilityState.recommendedTimeout ?? original,
    isScreenReaderEnabled: async () => accessibilityState.screenReader,
    isReduceMotionEnabled: async () => motionState.reduceMotion,
    sendAccessibilityEvent: (target: unknown, type: string) => focusEvents.push([target, type]),
  },
  ActivityIndicator: "ActivityIndicator",
  Alert: {
    alert: (_title: string, _message?: string, buttons: typeof alertButtons = []) => {
      alertButtons.splice(0, alertButtons.length, ...buttons);
    },
  },
  Animated: {
    Value: class {
      constructor(readonly value: number) {}
      interpolate() {
        return this;
      }
      setValue() {}
      stopAnimation() {}
    },
    View: "Animated.View",
    add: () => 0,
    multiply: () => 0,
    loop: () => ({
      start: () => {
        motionState.runningLoops += 1;
      },
      stop: () => {
        motionState.runningLoops -= 1;
      },
    }),
    parallel: () => animation,
    sequence: () => animation,
    timing: () => animation,
  },
  BackHandler: {
    addEventListener: (_event: string, handler: () => boolean) => {
      hardwareBackHandlers.add(handler);
      return { remove: () => hardwareBackHandlers.delete(handler) };
    },
  },
  AppState: { addEventListener: () => ({ remove: () => undefined }) },
  Keyboard: { addListener: () => ({ remove: () => undefined }), dismiss: () => undefined },
  Easing: {
    bezier: () => undefined,
    cubic: undefined,
    in: () => undefined,
    out: () => undefined,
    quad: undefined,
  },
  Image: "Image",
  KeyboardAvoidingView: "KeyboardAvoidingView",
  Linking: {},
  Modal: "Modal",
  PanResponder: { create: () => ({ panHandlers: {} }) },
  Platform: platformState,
  Pressable: "Pressable",
  RefreshControl: "RefreshControl",
  ScrollView: "ScrollView",
  StyleSheet: {
    absoluteFill: {},
    absoluteFillObject: {},
    create: <T>(styles: T) => styles,
  },
  Text: "Text",
  TextInput: "TextInput",
  TouchableOpacity: "TouchableOpacity",
  View: "View",
  useWindowDimensions: () => windowState,
  FlatList: "FlatList",
}));

mock.module("lucide-react-native", () => ({
  Baby: "Baby",
  BookOpen: "BookOpen",
  Calendar: "Calendar",
  CalendarClock: "CalendarClock",
  CalendarDays: "CalendarDays",
  CalendarPlus: "CalendarPlus",
  Car: "Car",
  ChartNoAxesColumn: "ChartNoAxesColumn",
  Check: "Check",
  ChevronDown: "ChevronDown",
  ChevronLeft: "ChevronLeft",
  ChevronRight: "ChevronRight",
  CircleDot: "CircleDot",
  Clock3: "Clock3",
  CookingPot: "CookingPot",
  Feather: "Feather",
  FileText: "FileText",
  Flower2: "Flower2",
  Hammer: "Hammer",
  Heart: "Heart",
  HeartHandshake: "HeartHandshake",
  HeartPulse: "HeartPulse",
  Home: "Home",
  House: "House",
  Lightbulb: "Lightbulb",
  ListChecks: "ListChecks",
  LogOut: "LogOut",
  MessageCircleHeart: "MessageCircleHeart",
  MoveHorizontal: "MoveHorizontal",
  PawPrint: "PawPrint",
  Pencil: "Pencil",
  Plus: "Plus",
  Repeat: "Repeat",
  Settings: "Settings",
  SlidersHorizontal: "SlidersHorizontal",
  Sprout: "Sprout",
  Trash2: "Trash2",
  TreePine: "TreePine",
  Users: "Users",
  Wallet: "Wallet",
  EllipsisVertical: "EllipsisVertical",
  X: "X",
  RefreshCw: "RefreshCw",
  Share2: "Share2",
  Undo2: "Undo2",
  Bell: "Bell",
  Clock: "Clock",
  Leaf: "Leaf",
  Search: "Search",
}));

mock.module("expo-font", () => ({ useFonts: () => [true] }));
mock.module("expo-status-bar", () => ({ StatusBar: "StatusBar" }));
mock.module("react-native-pager-view", () => ({ default: "PagerView" }));
mock.module("react-native-svg", () => ({ default: "Svg", Path: "Path" }));
mock.module("@react-native-community/datetimepicker", () => ({ default: "DateTimePicker" }));
mock.module("react-native-safe-area-context", () => ({
  SafeAreaProvider: "SafeAreaProvider",
  SafeAreaView: "SafeAreaView",
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));

mock.module("@utils/storage", () => ({
  storage: {
    getString: async (key: string) => storedValues.get(key) ?? null,
    remove: async (key: string) => {
      if (storageState.removeError) {
        throw storageState.removeError;
      }
      storedValues.delete(key);
      storageCalls.push({ action: "remove", key });
    },
    setString: async (key: string, value: string) => {
      storedValues.set(key, value);
      storageCalls.push({ action: "set", key, value });
    },
  },
}));
