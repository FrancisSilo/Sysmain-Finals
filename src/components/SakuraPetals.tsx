// src/components/SakuraPetals.tsx
import { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const Sakura = ({ delay }: { delay: number }) => {
  const fallAnim = useRef(new Animated.Value(-100)).current;
  const swayAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay * 1000),
        Animated.parallel([
          Animated.timing(fallAnim, {
            toValue: 900,
            duration: 8000 + Math.random() * 4000,
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(swayAnim, {
              toValue: 1,
              duration: 1000,
              useNativeDriver: true,
            }),
            Animated.timing(swayAnim, {
              toValue: -1,
              duration: 1000,
              useNativeDriver: true,
            }),
            Animated.timing(swayAnim, {
              toValue: 0,
              duration: 1000,
              useNativeDriver: true,
            }),
          ]),
        ]),
      ])
    ).start();
  }, [delay, fallAnim, swayAnim]);

  const rotate = swayAnim.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-15deg', '15deg'],
  });

  return (
    <Animated.View
      style={[
        styles.petal,
        {
          transform: [
            { translateY: fallAnim },
            { translateX: swayAnim.interpolate({ inputRange: [-1, 1], outputRange: [-30, 30] }) },
            { rotate },
          ],
        },
      ]}
    >
      <Svg width="16" height="16" viewBox="0 0 100 100">
        <Path
          d="M50,10 Q70,30 60,50 Q70,70 50,90 Q30,70 40,50 Q30,30 50,10"
          fill="#ffb7c5"
          stroke="#ff69b4"
          strokeWidth="3"
        />
      </Svg>
    </Animated.View>
  );
};

export default function SakuraPetals() {
  return (
    <View style={StyleSheet.absoluteFill}>
      {[...Array(8)].map((_, i) => (
        <Sakura key={i} delay={i * 0.5} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  petal: {
    position: 'absolute',
    left: Math.random() * 100 + '%',
    zIndex: 0,
  },
});