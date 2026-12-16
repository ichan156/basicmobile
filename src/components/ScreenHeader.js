import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function ScreenHeader({ title, subtitle, onBack, action }) {
  return (
    <View className="flex-row items-center gap-3 mb-4">
      <TouchableOpacity
        onPress={onBack}
        accessibilityLabel="Kembali"
        className="w-9 h-9 rounded-full bg-white border border-slate-200 items-center justify-center"
      >
        <Ionicons name="arrow-back" size={18} color="#334155" />
      </TouchableOpacity>

      <View className="flex-1">
        <Text className="text-lg font-bold text-slate-900">{title}</Text>
        {subtitle ? <Text className="text-xs text-slate-500 mt-0.5">{subtitle}</Text> : null}
      </View>

      {action}
    </View>
  );
}