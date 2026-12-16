import React from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function LoginScreen({
  loginNim,
  loginPass,
  loginError,
  onChangeNim,
  onChangePass,
  onLogin,
  onGuestLogin,
  loading,
}) {
  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="w-14 h-14 rounded-2xl bg-indigo-50 items-center justify-center self-center mb-3.5">
            <Ionicons name="checkmark-done-circle" size={32} color="#4F46E5" />
          </View>
          <Text className="text-2xl font-bold text-slate-900 text-center">BASIC</Text>
          <Text className="text-[13px] text-slate-500 text-center mt-1 mb-5">
            BCI Academic Smart IOT Campus
          </Text>

          <View className="bg-white rounded-2xl p-[18px] border border-slate-200">
            <Text className="text-base font-bold text-slate-900">Masuk Akun</Text>

            <Text className="text-[13px] font-semibold text-slate-700 mt-3 mb-1.5">
              NIM
            </Text>
            <TextInput
              className="border border-slate-300 rounded-[10px] px-3 py-2.5 text-sm text-slate-900 bg-white"
              placeholder="23456xxxx"
              value={loginNim}
              onChangeText={onChangeNim}
              autoCapitalize="none"
            />

            <Text className="text-[13px] font-semibold text-slate-700 mt-3 mb-1.5">
              Kata Sandi
            </Text>
            <TextInput
              className="border border-slate-300 rounded-[10px] px-3 py-2.5 text-sm text-slate-900 bg-white"
              placeholder="********"
              value={loginPass}
              onChangeText={onChangePass}
              secureTextEntry
            />

            {loginError ? (
              <Text className="text-red-700 text-[13px] mt-2.5 font-medium">{loginError}</Text>
            ) : null}

            <TouchableOpacity
              className="bg-indigo-600 rounded-xl py-[13px] items-center mt-[18px]"
              onPress={onLogin}
              disabled={loading}
            >
              <Text className="text-white text-[15px] font-bold">
                {loading ? 'Memasukkan...' : 'Masuk ke BASIC'}
              </Text>
            </TouchableOpacity>

            <View className="flex-row items-center mt-4">
              <View className="flex-1 h-px bg-slate-200" />
              <Text className="px-3 text-[11px] font-semibold text-slate-400">
                atau
              </Text>
              <View className="flex-1 h-px bg-slate-200" />
            </View>

            <TouchableOpacity
              className="mt-3 flex-row items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-[11px]"
              onPress={onGuestLogin}
              disabled={loading}
            >
              <Ionicons name="person-outline" size={16} color="#475569" />
              <Text className="text-slate-700 text-[13px] font-bold">
                Masuk sebagai Tamu
              </Text>
            </TouchableOpacity>

            <Text className="text-[10px] text-slate-400 text-center mt-2">
              Tamu melihat data contoh; akses admin tidak tersedia.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}