// src/screens/HomeScreen.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  FlatList,
  Text,
  TouchableOpacity,
  TextInput,
  Alert,
  Image,
  Modal,
  Animated,
  StyleSheet,
  StatusBar,
  Platform,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts, Oxanium_700Bold } from '@expo-google-fonts/oxanium';
import * as ImagePicker from 'expo-image-picker';
import { Video } from 'expo-av';
import { supabase } from '../lib/supabase';
import Svg, { Path } from 'react-native-svg';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH * 0.85;

interface Note {
  id: string;
  user_id: string;
  text: string;
  image_url?: string;
  video_url?: string;
  created_at: string;
}

/* --------------------------------------------------------------
   Sakura Petals
   -------------------------------------------------------------- */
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
            Animated.timing(swayAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
            Animated.timing(swayAnim, { toValue: -1, duration: 800, useNativeDriver: true }),
            Animated.timing(swayAnim, { toValue: 0, duration: 800, useNativeDriver: true }),
          ]),
        ]),
      ])
    ).start();
  }, [delay, fallAnim, swayAnim]);

  const rotate = swayAnim.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-15deg', '15deg'],
  });

  const translateX = swayAnim.interpolate({
    inputRange: [-1, 1],
    outputRange: [-30, 30],
  });

  return (
    <Animated.View
      style={[
        styles.petal,
        {
          left: `${Math.random() * 90}%`,
          transform: [{ translateY: fallAnim }, { translateX }, { rotate }],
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

const SakuraPetals = () => (
  <View style={StyleSheet.absoluteFill}>
    {[...Array(7)].map((_, i) => (
      <Sakura key={i} delay={i * 0.5} />
    ))}
  </View>
);

/* --------------------------------------------------------------
   Main HomeScreen
   -------------------------------------------------------------- */
export default function HomeScreen({ navigation }: any) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [newText, setNewText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const fabScale = useRef(new Animated.Value(1)).current;

  /* ------------------- GET USER ------------------- */
  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) setCurrentUserId(user.id);
    };
    getUser();
  }, []);

  /* ------------------- FETCH NOTES ------------------- */
  const fetchNotes = async () => {
    if (!currentUserId) return;

    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', currentUserId)
      .order('created_at', { ascending: false });

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      setNotes(data || []);
    }
  };

  /* ------------------- INITIAL LOAD + REALTIME ------------------- */
  useEffect(() => {
    if (currentUserId) fetchNotes();

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(fabScale, { toValue: 1.15, duration: 800, useNativeDriver: true }),
        Animated.timing(fabScale, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    );
    pulse.start();

    const subscription = supabase
      .channel('notes-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notes', filter: `user_id=eq.${currentUserId}` },
        () => fetchNotes()
      )
      .subscribe();

    return () => {
      pulse.stop();
      supabase.removeChannel(subscription);
    };
  }, [currentUserId, fabScale]);

  /* ------------------- FONT ------------------- */
  const [fontsLoaded] = useFonts({ Oxanium_700Bold });
  if (!fontsLoaded || !currentUserId) return null;

  /* ------------------- MEDIA PICKER ------------------- */
  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!result.canceled) setSelectedImage(result.assets[0].uri);
  };

  const pickVideo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
    });
    if (!result.canceled) setSelectedVideo(result.assets[0].uri);
  };

  /* ------------------- UPLOAD ------------------- */
  const uploadMedia = async (uri: string, type: 'image' | 'video'): Promise<string | null> => {
    if (!currentUserId) return null;

    const fileExt = type === 'image' ? 'jpg' : 'mp4';
    const fileName = `${Date.now()}.${fileExt}`;
    const bucket = type === 'image' ? 'images' : 'videos';
    const filePath = `${currentUserId}/${fileName}`;

    try {
      const response = await fetch(uri);
      const blob = await response.blob();

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, blob, {
          contentType: type === 'image' ? 'image/jpeg' : 'video/mp4',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: signed, error: signError } = await supabase.storage
        .from(bucket)
        .createSignedUrl(filePath, 60 * 60 * 24 * 365);

      if (signError || !signed) throw signError || new Error('No signed URL');

      return signed.signedUrl;
    } catch (err: any) {
      Alert.alert('Upload Failed', err.message);
      return null;
    }
  };

  /* ------------------- SAVE ------------------- */
  const handleSave = async () => {
    if (!newText.trim()) {
      Alert.alert('Error', 'Note text is required');
      return;
    }

    setIsUploading(true);

    let imageUrl = '';
    let videoUrl = '';

    if (selectedImage) imageUrl = (await uploadMedia(selectedImage, 'image')) ?? '';
    if (selectedVideo) videoUrl = (await uploadMedia(selectedVideo, 'video')) ?? '';

    const payload: any = {
      user_id: currentUserId,
      text: newText,
      image_url: imageUrl || null,
      video_url: videoUrl || null,
    };

    let error;
    if (editingNote) {
      payload.image_url = imageUrl || editingNote.image_url;
      payload.video_url = videoUrl || editingNote.video_url;
      ({ error } = await supabase.from('notes').update(payload).eq('id', editingNote.id));
    } else {
      ({ error } = await supabase.from('notes').insert(payload));
    }

    setIsUploading(false);

    if (error) {
      Alert.alert('Save Failed', error.message);
    } else {
      resetForm();
      await fetchNotes();
    }
  };

  /* ------------------- DELETE (WORKS) ------------------- */
  const handleDelete = async (id: string) => {
    Alert.alert('Delete Note', 'This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('notes').delete().eq('id', id);
          if (error) {
            Alert.alert('Delete Failed', error.message);
          } else {
            await fetchNotes(); // Force refresh
          }
        },
      },
    ]);
  };

  /* ------------------- EDIT / RESET ------------------- */
  const openEdit = (note: Note) => {
    setEditingNote(note);
    setNewText(note.text);
    setSelectedImage(note.image_url || null);
    setSelectedVideo(note.video_url || null);
    setModalVisible(true);
  };

  const resetForm = () => {
    setModalVisible(false);
    setEditingNote(null);
    setNewText('');
    setSelectedImage(null);
    setSelectedVideo(null);
  };

  /* ------------------- RENDER NOTE ------------------- */
  const renderNote = ({ item }: { item: Note }) => (
    <View style={styles.noteCardContainer}>
      <View style={styles.noteCard}>
        <Text style={styles.noteText}>{item.text}</Text>

        {item.image_url && (
          <Image
            source={{ uri: item.image_url }}
            style={styles.mediaImage}
            resizeMode="contain"
          />
        )}

        {item.video_url && (
          <Video
            source={{ uri: item.video_url }}
            style={styles.mediaVideo}
            useNativeControls
            resizeMode="contain"
            isLooping={false}
          />
        )}

        <View style={styles.noteActions}>
          <TouchableOpacity onPress={() => openEdit(item)} style={styles.actionBtn}>
            <Text style={styles.actionText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleDelete(item.id)}
            style={[styles.actionBtn, styles.deleteBtn]}
          >
            <Text style={styles.actionText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  /* ------------------- UI ------------------- */
  return (
    <>
      <StatusBar barStyle="light-content" translucent />
      <LinearGradient colors={['#1a1a2e', '#16213e', '#0f3460']} style={styles.container}>
        <SakuraPetals />

        <View style={styles.header}>
          <Text style={styles.title}>Sysmain-ANI</Text>
          <TouchableOpacity onPress={() => supabase.auth.signOut()} style={styles.signOutBtn}>
            <LinearGradient colors={['#ff6ec7', '#7873f5']} style={styles.signOutGradient}>
              <Text style={styles.signOutText}>Sign Out</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* SCROLLABLE FLATLIST */}
        <FlatList
          data={notes}
          renderItem={renderNote}
          keyExtractor={(item) => item.id}
          contentContainerStyle={notes.length === 0 ? styles.emptyList : styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No notes yet. Tap + to create one!</Text>
            </View>
          }
          showsVerticalScrollIndicator={true}
          style={styles.flatList} // Critical for scroll
        />

        {/* FAB - FULLY VISIBLE */}
        <Animated.View style={[styles.fab, { transform: [{ scale: fabScale }] }]}>
          <TouchableOpacity
            onPress={() => {
              resetForm();
              setModalVisible(true);
            }}
            style={styles.fabButton}
          >
            <Text style={styles.fabText}>+</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Modal */}
        <Modal visible={modalVisible} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>
                {editingNote ? 'Edit Note' : 'New Note'}
              </Text>

              <TextInput
                style={styles.modalInput}
                placeholder="What's on your mind?"
                placeholderTextColor="#888"
                value={newText}
                onChangeText={setNewText}
                multiline
              />

              <View style={styles.mediaPreview}>
                {selectedImage && (
                  <View style={styles.previewContainer}>
                    <Image source={{ uri: selectedImage }} style={styles.previewImage} />
                    {editingNote && (
                      <View style={styles.mediaActions}>
                        <TouchableOpacity onPress={() => setSelectedImage(null)} style={styles.removeBtn}>
                          <Text style={styles.removeText}>Remove</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={pickImage} style={styles.replaceBtn}>
                          <Text style={styles.replaceText}>Replace</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                )}
                {selectedVideo && (
                  <View style={styles.previewContainer}>
                    <Video
                      source={{ uri: selectedVideo }}
                      style={styles.previewVideo}
                      useNativeControls
                      resizeMode="contain"
                    />
                    {editingNote && (
                      <View style={styles.mediaActions}>
                        <TouchableOpacity onPress={() => setSelectedVideo(null)} style={styles.removeBtn}>
                          <Text style={styles.removeText}>Remove</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={pickVideo} style={styles.replaceBtn}>
                          <Text style={styles.replaceText}>Replace</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                )}
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity onPress={pickImage} style={styles.mediaBtn}>
                  <Text style={styles.mediaBtnText}>Image</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={pickVideo} style={styles.mediaBtn}>
                  <Text style={styles.mediaBtnText}>Video</Text>
                </TouchableOpacity>
              </View>

              {isUploading && (
                <View style={{ marginVertical: 10 }}>
                  <ActivityIndicator color="#ff6ec7" size="large" />
                  <Text style={{ color: '#aaa', textAlign: 'center', marginTop: 8 }}>
                    Uploading...
                  </Text>
                </View>
              )}

              <View style={styles.modalButtons}>
                <TouchableOpacity onPress={resetForm} style={styles.cancelBtn}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSave}
                  style={styles.saveBtn}
                  disabled={isUploading}
                >
                  <LinearGradient
                    colors={['#ff6ec7', '#7873f5']}
                    style={styles.saveGradient}
                  >
                    <Text style={styles.saveText}>
                      {isUploading ? 'Saving...' : 'Save'}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </LinearGradient>
    </>
  );
}

/* --------------------------------------------------------------
   Styles
   -------------------------------------------------------------- */
const styles = StyleSheet.create({
  container: { flex: 1 },
  petal: { position: 'absolute', zIndex: 0 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: Platform.OS === 'android' ? 50 : 60,
  },
  title: {
    fontFamily: 'Oxanium_700Bold',
    fontSize: 28,
    color: '#fff',
    textShadowColor: '#ff6ec7',
    textShadowRadius: 10,
  },
  signOutBtn: { borderRadius: 12, overflow: 'hidden' },
  signOutGradient: { paddingHorizontal: 16, paddingVertical: 8 },
  signOutText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },

  // SCROLLABLE FLATLIST
  flatList: {
    flex: 1, // Critical!
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 140, // Space for FAB
    flexGrow: 1,
  },
  emptyList: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  empty: { alignItems: 'center', marginTop: 100 },
  emptyText: { color: '#aaa', fontSize: 16, textAlign: 'center' },

  noteCardContainer: { alignItems: 'center', paddingVertical: 8 },
  noteCard: {
    width: CARD_WIDTH,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    shadowColor: '#ff6ec7',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  noteText: { color: '#fff', fontSize: 16, marginBottom: 8 },
  mediaImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginTop: 8,
    backgroundColor: '#000',
  },
  mediaVideo: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginTop: 8,
  },
  noteActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 12, gap: 12 },
  actionBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  deleteBtn: { backgroundColor: 'rgba(255,0,0,0.3)' },
  actionText: { color: '#fff', fontSize: 12, fontWeight: '600' },

  // FAB - FULLY VISIBLE
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 100, // Above bottom nav
    width: 64,
    height: 64,
    borderRadius: 32,
    elevation: 12,
    shadowColor: '#ff6ec7',
    shadowOpacity: 0.8,
    shadowRadius: 20,
  },
  fabButton: {
    flex: 1,
    backgroundColor: '#ff6ec7',
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabText: { color: '#fff', fontSize: 32, fontWeight: 'bold' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: 'rgba(30,30,50,0.95)',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  modalTitle: {
    fontFamily: 'Oxanium_700Bold',
    fontSize: 24,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16,
  },
  modalInput: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    color: '#fff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  mediaPreview: { flexDirection: 'row', gap: 12, marginBottom: 16, flexWrap: 'wrap' },
  previewContainer: { position: 'relative' },
  previewImage: { width: 100, height: 100, borderRadius: 12 },
  previewVideo: { width: 100, height: 100, borderRadius: 12 },
  mediaActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  removeBtn: {
    backgroundColor: 'rgba(255,0,0,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  replaceBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  removeText: { color: '#ff6ec7', fontSize: 10 },
  replaceText: { color: '#fff', fontSize: 10 },
  mediaBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    padding: 12,
    borderRadius: 12,
    flex: 1,
    alignItems: 'center',
  },
  mediaBtnText: { color: '#fff', fontWeight: '600' },
  modalActions: { flexDirection: 'row', gap: 12, marginBottom: 10 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between' },
  cancelBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  cancelText: { color: '#aaa' },
  saveBtn: { flex: 1, marginLeft: 12, borderRadius: 12, overflow: 'hidden' },
  saveGradient: { paddingVertical: 14, alignItems: 'center' },
  saveText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});