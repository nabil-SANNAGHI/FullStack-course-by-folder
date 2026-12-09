// file: examples/1.11/broken/variance-annotation.mts
export interface BadProp<out T> {
  put: (value: T) => void;
}
