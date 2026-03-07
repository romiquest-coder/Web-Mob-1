import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, Modal, FlatList, StyleSheet, Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT, RADIUS } from '../../constants/theme';

const { height: SCREEN_H } = Dimensions.get('window');

export type DropdownOption = { value: string; label: string };

type FilterDropdownProps = {
  label: string;
  options: DropdownOption[];
  value: string;
  onSelect: (value: string) => void;
  testID?: string;
};

export default function FilterDropdown({ label, options, value, onSelect, testID }: FilterDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const selected = options.find(o => o.value === value);
  const displayLabel = selected?.label || label;

  return (
    <>
      <TouchableOpacity
        testID={testID}
        style={styles.trigger}
        onPress={() => setIsOpen(true)}
        activeOpacity={0.7}
      >
        <Text style={styles.triggerText}>{displayLabel}</Text>
        <Ionicons name="chevron-down" size={14} color="#FFFFFF" />
      </TouchableOpacity>

      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
        statusBarTranslucent
      >
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={() => setIsOpen(false)}
        >
          <View style={styles.menu}>
            <Text style={styles.menuTitle}>{label}</Text>
            <FlatList
              data={options}
              keyExtractor={(item) => item.value}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const isActive = value === item.value;
                return (
                  <TouchableOpacity
                    style={[styles.item, isActive && styles.itemActive]}
                    onPress={() => {
                      onSelect(item.value);
                      setIsOpen(false);
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.itemText, isActive && styles.itemTextActive]}>
                      {item.label}
                    </Text>
                    {isActive && <Ionicons name="checkmark" size={18} color={COLORS.primary} />}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    gap: 4,
  },
  triggerText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '500',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  menu: {
    backgroundColor: '#18181B',
    borderRadius: 20,
    width: '100%',
    maxHeight: SCREEN_H * 0.5,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.4)',
    textTransform: 'uppercase',
    letterSpacing: 1,
    paddingHorizontal: 20,
    paddingBottom: 8,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  itemActive: {
    backgroundColor: 'rgba(255,107,53,0.1)',
  },
  itemText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  itemTextActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
});
