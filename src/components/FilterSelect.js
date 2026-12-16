import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal } from 'react-native';

export default function FilterSelect({ label, value, options, onSelect }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <TouchableOpacity
        onPress={() => setOpen(true)}
        className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
      >
        <Text className="text-[10px] text-slate-500">{label}</Text>
        <Text className="text-xs font-semibold text-slate-900 mt-0.5">{value}</Text>
      </TouchableOpacity>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View className="flex-1 bg-black/40 items-center justify-center p-4">
          <View className="bg-white w-full max-w-sm rounded-2xl p-4">
            <Text className="text-base font-bold text-slate-900 mb-2">{label}</Text>
            {options.map((option) => (
              <TouchableOpacity
                key={option.value}
                onPress={() => {
                  onSelect(option.value);
                  setOpen(false);
                }}
                className="py-3 border-b border-slate-100"
              >
                <Text
                  className={`text-sm ${
                    option.value === value
                      ? 'font-bold text-indigo-600'
                      : 'text-slate-700'
                  }`}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              onPress={() => setOpen(false)}
              className="mt-3 items-center py-2"
            >
              <Text className="text-xs font-semibold text-slate-500">Batal</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}