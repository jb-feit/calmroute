// AsyncStorage works on iOS, Android and web (localStorage under the hood).
import AsyncStorage from "@react-native-async-storage/async-storage";

export async function remove(key) {
  await AsyncStorage.removeItem(key);
}
