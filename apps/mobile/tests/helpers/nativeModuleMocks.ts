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

export const windowDimensions = { fontScale: 1, height: 800, scale: 2, width: 411 };

export const hardwareBackHandlers = new Set<() => boolean>();

export const storageCalls: Array<{ key: string; value?: string; action: "set" | "remove" }> = [];

mock.module("expo-constants", () => ({
  default: constantsState,
}));

mock.module("expo-device", () => ({
  isDevice: deviceState.isDevice,
  default: deviceState,
}));

const animation = { start: () => undefined, stop: () => undefined };

mock.module("react-native", () => ({
  AccessibilityInfo: {
    addEventListener: () => ({ remove: () => undefined }),
    isReduceMotionEnabled: async () => false,
  },
  ActivityIndicator: "ActivityIndicator",
  Alert: { alert: () => undefined },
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
    loop: () => animation,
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
  Easing: { cubic: undefined, in: () => undefined, out: () => undefined, quad: undefined },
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
  useWindowDimensions: () => windowDimensions,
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
    getString: async () => null,
    remove: async (key: string) => {
      storageCalls.push({ action: "remove", key });
    },
    setString: async (key: string, value: string) => {
      storageCalls.push({ action: "set", key, value });
    },
  },
}));
