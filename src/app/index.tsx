import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SCREEN_HEIGHT = Dimensions.get('window').height;

const SHIP_WIDTH = 60;
const SHIP_HEIGHT = 90;
const SHIP_BOTTOM = 140;

const MOVE_STEP = 30;
const ASTEROID_SIZE = 44;
const FALL_STEP = 6;
const GAME_TICK_MS = 50;

const HIGH_SCORE_KEY = 'SPACE_ESCAPE_HIGH_SCORE';
const STAR_COUNT = 60;

const getRandomX = () => {
  return Math.random() * (SCREEN_WIDTH - ASTEROID_SIZE);
};

const getInitialShipX = () => (SCREEN_WIDTH - SHIP_WIDTH) / 2;

const generateStars = () => {
  return Array.from({ length: STAR_COUNT }).map((_, index) => ({
    id: index,
    x: Math.random() * SCREEN_WIDTH,
    y: Math.random() * SCREEN_HEIGHT,
    size: Math.random() * 2 + 1,
    baseOpacity: Math.random() * 0.5 + 0.3,
    twinkles: index % 3 === 0,
  }));
};

const STARS = generateStars();

export default function Index() {
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [shipX, setShipX] = useState(getInitialShipX());
  const [asteroidX, setAsteroidX] = useState(getRandomX());
  const [asteroidY, setAsteroidY] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isGameStarted, setIsGameStarted] = useState(false);
  const [gameKey, setGameKey] = useState(0);

  const shipXRef = useRef(shipX);
  const asteroidXRef = useRef(asteroidX);

  const shipXAnim = useRef(new Animated.Value(shipX)).current;
  const asteroidSpin = useRef(new Animated.Value(0)).current;
  const engineGlow = useRef(new Animated.Value(0)).current;
  const starTwinkle = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    shipXRef.current = shipX;
    Animated.timing(shipXAnim, {
      toValue: shipX,
      duration: 150,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [shipX]);

  useEffect(() => {
    asteroidXRef.current = asteroidX;
  }, [asteroidX]);

  useEffect(() => {
    const spinLoop = Animated.loop(
      Animated.timing(asteroidSpin, {
        toValue: 1,
        duration: 3000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    spinLoop.start();
    return () => spinLoop.stop();
  }, []);

  useEffect(() => {
    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(engineGlow, {
          toValue: 1,
          duration: 400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(engineGlow, {
          toValue: 0,
          duration: 400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    glowLoop.start();
    return () => glowLoop.stop();
  }, []);

  useEffect(() => {
    const twinkleLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(starTwinkle, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(starTwinkle, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    twinkleLoop.start();
    return () => twinkleLoop.stop();
  }, []);

  useEffect(() => {
    const loadHighScore = async () => {
      try {
        const savedValue = await AsyncStorage.getItem(HIGH_SCORE_KEY);
        if (savedValue !== null) {
          setHighScore(parseInt(savedValue, 10));
        }
      } catch (error) {
        console.log('Failed to load high score:', error);
      }
    };
    loadHighScore();
  }, []);

  useEffect(() => {
    const saveHighScoreIfNeeded = async () => {
      if (isGameOver && score > highScore) {
        try {
          await AsyncStorage.setItem(HIGH_SCORE_KEY, score.toString());
          setHighScore(score);
        } catch (error) {
          console.log('Failed to save high score:', error);
        }
      }
    };
    saveHighScoreIfNeeded();
  }, [isGameOver]);

  const handleStartGame = () => {
    setIsGameStarted(true);
  };

  const moveLeft = () => {
    if (isGameOver) return;
    setShipX((prevX) => {
      const newX = prevX - MOVE_STEP;
      return Math.max(newX, 0);
    });
  };

  const moveRight = () => {
    if (isGameOver) return;
    setShipX((prevX) => {
      const newX = prevX + MOVE_STEP;
      const maxX = SCREEN_WIDTH - SHIP_WIDTH;
      return Math.min(newX, maxX);
    });
  };

  const checkCollision = (currentAsteroidX: number, currentAsteroidY: number) => {
    const currentShipX = shipXRef.current;

    const shipLeft = currentShipX;
    const shipRight = currentShipX + SHIP_WIDTH;
    const shipTop = SCREEN_HEIGHT - SHIP_BOTTOM - SHIP_HEIGHT;
    const shipBottom = SCREEN_HEIGHT - SHIP_BOTTOM;

    const asteroidLeft = currentAsteroidX;
    const asteroidRight = currentAsteroidX + ASTEROID_SIZE;
    const asteroidTop = currentAsteroidY;
    const asteroidBottom = currentAsteroidY + ASTEROID_SIZE;

    const overlapsHorizontally = shipLeft < asteroidRight && shipRight > asteroidLeft;
    const overlapsVertically = shipTop < asteroidBottom && shipBottom > asteroidTop;

    return overlapsHorizontally && overlapsVertically;
  };

  useEffect(() => {
    if (!isGameStarted) return;

    const intervalId = setInterval(() => {
      setAsteroidY((prevY) => {
        const newY = prevY + FALL_STEP;

        const hasCollided = checkCollision(asteroidXRef.current, newY);
        if (hasCollided) {
          setIsGameOver(true);
          clearInterval(intervalId);
          return newY;
        }

        if (newY > SCREEN_HEIGHT) {
          setScore((prevScore) => prevScore + 1);
          setAsteroidX(getRandomX());
          return 0;
        }

        return newY;
      });
    }, GAME_TICK_MS);

    return () => clearInterval(intervalId);
  }, [gameKey, isGameStarted]);

  const handleRestart = () => {
    setScore(0);
    setShipX(getInitialShipX());
    shipXAnim.setValue(getInitialShipX());
    setAsteroidX(getRandomX());
    setAsteroidY(0);
    setIsGameOver(false);
    setIsGameStarted(true);
    setGameKey((prevKey) => prevKey + 1);
  };

  const spinInterpolation = asteroidSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const glowOpacity = engineGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 1],
  });

  const twinkleOpacity = starTwinkle.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 1],
  });

  // Show the big centered layout only on the menu screen (before play, or after game over)
  const showMenuLayout = !isGameStarted || isGameOver;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <LinearGradient
        colors={['#0F0C29', '#302B63', '#24243E']}
        style={StyleSheet.absoluteFill}
      />

      {STARS.map((star) => (
        <Animated.View
          key={star.id}
          style={{
            position: 'absolute',
            left: star.x,
            top: star.y,
            width: star.size,
            height: star.size,
            borderRadius: star.size / 2,
            backgroundColor: '#FFFFFF',
            opacity: star.twinkles ? twinkleOpacity : star.baseOpacity,
          }}
        />
      ))}

      {/* ----- MENU LAYOUT: big centered title + score, shown before/after play ----- */}
      {showMenuLayout && (
        <>
          <Text style={styles.titleLarge}>Space Escape Runner</Text>

          <View style={styles.scoreRowCentered}>
            <View style={styles.scoreCard}>
              <Text style={styles.scoreLabel}>Score</Text>
              <Text style={styles.scoreValue}>{score}</Text>
            </View>
            <View style={styles.scoreCard}>
              <Text style={styles.scoreLabel}>Best</Text>
              <Text style={styles.highScoreValue}>{highScore}</Text>
            </View>
          </View>
        </>
      )}

      {!isGameStarted && !isGameOver && (
        <TouchableOpacity style={styles.startButton} onPress={handleStartGame} activeOpacity={0.8}>
          <LinearGradient
            colors={['#4ADE80', '#22C55E']}
            style={styles.startButtonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.startButtonText}>Start Game</Text>
          </LinearGradient>
        </TouchableOpacity>
      )}

      {/* ----- GAMEPLAY HUD: small title + corner score badges, shown only while playing ----- */}
      {isGameStarted && !isGameOver && (
        <>
          <Text style={styles.titleSmall}>Space Escape Runner</Text>

          <View style={styles.hudTopLeft}>
            <Text style={styles.hudLabel}>SCORE</Text>
            <Text style={styles.hudScoreValue}>{score}</Text>
          </View>

          <View style={styles.hudTopRight}>
            <Text style={styles.hudLabel}>BEST</Text>
            <Text style={styles.hudHighScoreValue}>{highScore}</Text>
          </View>
        </>
      )}

      {isGameStarted && !isGameOver && (
        <Animated.View
          style={[
            styles.asteroidContainer,
            {
              left: asteroidX,
              top: asteroidY,
              transform: [{ rotate: spinInterpolation }],
            },
          ]}
        >
          <View style={styles.asteroidCore}>
            <View style={styles.craterLarge} />
            <View style={styles.craterSmall} />
            <View style={styles.craterTiny} />
          </View>
        </Animated.View>
      )}

      {isGameStarted && !isGameOver && (
        <Animated.View
          style={[
            styles.spaceshipContainer,
            { transform: [{ translateX: shipXAnim }] },
          ]}
        >
          <View style={styles.shipWrapper}>
            <View style={styles.shipNoseTip} />
            <View style={styles.shipNose} />
            <View style={styles.shipBody}>
              <View style={styles.cockpitGlow} />
              <View style={styles.cockpit} />
              <View style={styles.hullStripe} />
            </View>
            <View style={styles.wingsRow}>
              <View style={styles.wingLeft} />
              <View style={styles.wingRight} />
            </View>
            <View style={styles.thrusterRow}>
              <Animated.View style={[styles.engineFlame, { opacity: glowOpacity }]} />
              <View style={styles.thruster} />
              <View style={styles.thruster} />
              <Animated.View style={[styles.engineFlame, { opacity: glowOpacity }]} />
            </View>
          </View>
        </Animated.View>
      )}

      {isGameStarted && !isGameOver && (
        <View style={styles.controlsRow}>
          <TouchableOpacity style={styles.controlButton} onPress={moveLeft} activeOpacity={0.6}>
            <Text style={styles.controlButtonText}>◀</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.controlButton} onPress={moveRight} activeOpacity={0.6}>
            <Text style={styles.controlButtonText}>▶</Text>
          </TouchableOpacity>
        </View>
      )}

      {isGameOver && (
        <View style={styles.gameOverOverlay}>
          <Text style={styles.gameOverText}>Game Over</Text>
          <Text style={styles.finalScoreText}>Final Score: {score}</Text>
          <Text style={styles.finalHighScoreText}>Best Score: {highScore}</Text>
          <TouchableOpacity onPress={handleRestart} activeOpacity={0.8}>
            <LinearGradient
              colors={['#4ADE80', '#22C55E']}
              style={styles.restartButton}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={styles.restartButtonText}>Play Again</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },

  // ----- Menu layout (centered) -----
  titleLarge: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 24,
    textAlign: 'center',
    letterSpacing: 1,
    textShadowColor: 'rgba(74, 222, 128, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  scoreRowCentered: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 50,
  },
  scoreCard: {
    backgroundColor: 'rgba(26, 31, 46, 0.7)',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(74, 222, 128, 0.3)',
  },
  scoreLabel: {
    fontSize: 13,
    color: '#8A93A8',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  scoreValue: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#4ADE80',
  },
  highScoreValue: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#FBBF24',
  },
  startButton: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  startButtonGradient: {
    paddingVertical: 16,
    paddingHorizontal: 50,
    borderRadius: 14,
  },
  startButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0B0E17',
  },

  // ----- Gameplay HUD (top corners) -----
  titleSmall: {
    position: 'absolute',
    top: 100,
    alignSelf: 'center',
    fontSize: 20,
    fontWeight: '700',
    color: 'rgb(255, 255, 255)',
    letterSpacing: 1,
  },
  hudTopLeft: {
    position: 'absolute',
    top: 50,
    left: 20,
    backgroundColor: 'rgba(26, 31, 46, 0.7)',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: 'rgba(74, 222, 128, 0.3)',
  },
  hudTopRight: {
    position: 'absolute',
    top: 50,
    right: 20,
    backgroundColor: 'rgba(26, 31, 46, 0.7)',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: 'flex-end',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.3)',
  },
  hudLabel: {
    fontSize: 10,
    color: '#8A93A8',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  hudScoreValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#4ADE80',
  },
  hudHighScoreValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FBBF24',
  },

  // ----- Asteroid -----
  asteroidContainer: {
    position: 'absolute',
    width: ASTEROID_SIZE,
    height: ASTEROID_SIZE,
  },
  asteroidCore: {
    width: ASTEROID_SIZE,
    height: ASTEROID_SIZE,
    borderRadius: 12,
    backgroundColor: '#78716C',
    borderWidth: 2,
    borderColor: '#57534E',
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
  },
  craterLarge: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#57534E',
    top: 6,
    left: 8,
  },
  craterSmall: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#57534E',
    bottom: 8,
    right: 6,
  },
  craterTiny: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#44403C',
    bottom: 14,
    left: 6,
  },

  // ----- Spaceship -----
  spaceshipContainer: {
    position: 'absolute',
    bottom: SHIP_BOTTOM,
    left: 0,
  },
  shipWrapper: {
    alignItems: 'center',
  },
  shipNoseTip: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderBottomWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#38BDF8',
  },
  shipNose: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderLeftWidth: 16,
    borderRightWidth: 16,
    borderBottomWidth: 26,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#F1F5F9',
    marginTop: -2,
  },
  shipBody: {
    width: 34,
    height: 42,
    backgroundColor: '#F1F5F9',
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cockpitGlow: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#38BDF8',
    opacity: 0.3,
  },
  cockpit: {
    width: 13,
    height: 13,
    borderRadius: 6.5,
    backgroundColor: '#38BDF8',
    borderWidth: 1.5,
    borderColor: '#BAE6FD',
  },
  hullStripe: {
    position: 'absolute',
    bottom: 4,
    width: 22,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#4ADE80',
  },
  wingsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 64,
    marginTop: -16,
  },
  wingLeft: {
    width: 16,
    height: 22,
    backgroundColor: '#4ADE80',
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 12,
    transform: [{ skewY: '20deg' }],
  },
  wingRight: {
    width: 16,
    height: 22,
    backgroundColor: '#4ADE80',
    borderTopRightRadius: 4,
    borderBottomRightRadius: 12,
    transform: [{ skewY: '-20deg' }],
  },
  thrusterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  thruster: {
    width: 8,
    height: 10,
    backgroundColor: '#F97316',
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  },
  engineFlame: {
    width: 5,
    height: 14,
    borderRadius: 3,
    backgroundColor: '#FBBF24',
  },

  // ----- Controls -----
  controlsRow: {
    position: 'absolute',
    bottom: 50,
    flexDirection: 'row',
    gap: 24,
  },
  controlButton: {
    backgroundColor: 'rgba(26, 31, 46, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(74, 222, 128, 0.4)',
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlButtonText: {
    color: '#4ADE80',
    fontSize: 26,
    fontWeight: '700',
  },

  // ----- Game Over -----
  gameOverOverlay: {
    position: 'absolute',
    alignItems: 'center',
    backgroundColor: 'rgba(26, 31, 46, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.4)',
    borderRadius: 24,
    paddingVertical: 40,
    paddingHorizontal: 50,
  },
  gameOverText: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#F87171',
    marginBottom: 16,
  },
  finalScoreText: {
    fontSize: 18,
    color: '#FFFFFF',
    marginBottom: 6,
  },
  finalHighScoreText: {
    fontSize: 16,
    color: '#FBBF24',
    marginBottom: 24,
  },
  restartButton: {
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 14,
  },
  restartButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0B0E17',
  },
});