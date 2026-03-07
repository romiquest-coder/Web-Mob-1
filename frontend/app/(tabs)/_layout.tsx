import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../../src/constants/theme';
import { Platform } from 'react-native';

function FoodCardIcon({ color, size }: { color: string; size: number }) {
  return (
    <View style={[iconStyles.foodcardWrap, { borderColor: color }]}>
      <Ionicons name="restaurant" size={size - 8} color={color} />
    </View>
  );
}

const iconStyles = StyleSheet.create({
  foodcardWrap: {
    width: 28, height: 28, borderRadius: 6,
    borderWidth: 2, alignItems: 'center', justifyContent: 'center',
  },
});

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.gray400,
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopWidth: 1,
          borderTopColor: COLORS.gray100,
          height: Platform.OS === 'ios' ? 88 : 64,
          paddingBottom: Platform.OS === 'ios' ? 28 : 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Feed',
          tabBarTestID: 'bottom-nav-feed',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: 'FoodCard',
          tabBarTestID: 'bottom-nav-post-foodcard',
          tabBarActiveTintColor: '#10B981',
          tabBarIcon: ({ color, focused, size }) => (
            <FoodCardIcon color={focused ? '#10B981' : color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="surprise"
        options={{
          title: 'Surprise',
          tabBarTestID: 'bottom-nav-ai-search',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="sparkles-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarTestID: 'bottom-nav-profile',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="people-outline" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
