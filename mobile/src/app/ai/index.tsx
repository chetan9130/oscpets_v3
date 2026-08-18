import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Text, ScrollView, TextInput, TouchableOpacity, Alert, ActivityIndicator, FlatList, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../store/auth.store';
import { petService } from '../../services/pet.service';
import { aiService } from '../../services/ai.service';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import Ionicons from '@expo/vector-icons/Ionicons';

const CHIPS: Record<string, string[]> = {
  vet: ['Puppy vaccine checklist?', 'Why is my cat not eating?', 'Dog ticks home remedy?'],
  nutrition: ['Safe fruits for dogs?', 'Best food for Persian cats?', 'How much food per day?'],
  training: ['Stop puppy barking?', 'Cat scratching furniture?', 'How to leash train?'],
};

export default function PetAIScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const user = useAuthStore((state) => state.user);

  const [topic, setTopic] = useState<'vet' | 'nutrition' | 'training'>('vet');
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'ai'; text: string }>>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedPet, setSelectedPet] = useState<any>(null);
  
  // Settings for custom API Key
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [customKey, setCustomKey] = useState('');

  const scrollViewRef = useRef<ScrollView>(null);

  // Fetch User's Pets for Context
  const { data: pets } = useQuery({
    queryKey: ['userPets', user?._id],
    queryFn: () => (user?._id ? petService.getUserPets(user._id) : Promise.resolve([])),
    enabled: !!user?._id,
  });

  // Initialize Welcome Message
  useEffect(() => {
    const welcome = {
      vet: `Hello! I'm your Veterinary AI Assistant. How can I help with your pet's health today?`,
      nutrition: `Hi! I'm your Pet Nutrition Advisor. Ask me anything about portion sizes or diet selection!`,
      training: `Welcome! I'm your behavior training coach. What commands or behaviors are we working on?`,
    };
    setMessages([{ sender: 'ai', text: welcome[topic] }]);
  }, [topic]);

  // Load custom API key on open settings
  useEffect(() => {
    if (isSettingsOpen) {
      aiService.getSavedApiKey().then(setCustomKey);
    }
  }, [isSettingsOpen]);

  const handleSaveApiKey = async () => {
    await aiService.saveApiKey(customKey);
    setIsSettingsOpen(false);
    Alert.alert('Settings Saved', 'Your custom OpenRouter API key has been saved securely.');
  };

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || isLoading) return;

    const userText = textToSend;
    setInputText('');
    setMessages((prev) => [...prev, { sender: 'user', text: userText }]);
    setIsLoading(true);

    try {
      const apiKey = await aiService.getSavedApiKey();
      if (!apiKey) {
        Alert.alert(
          'API Key Required',
          'Please configure an OpenRouter API key. Tap the settings gear icon at the top right.',
          [{ text: 'Configure', onPress: () => setIsSettingsOpen(true) }]
        );
        setIsLoading(false);
        return;
      }

      // Add pet context if selected
      let prefix = '';
      if (selectedPet) {
        prefix = `[Context: Context is about my pet ${selectedPet.name}, a ${selectedPet.age}-year-old ${selectedPet.gender.toLowerCase()} ${selectedPet.breed} ${selectedPet.type.toLowerCase()}, weighing ${selectedPet.weight} kg. General notes: ${selectedPet.medicalNotes || 'none'}]\n`;
      }

      const systemPrompt = aiService.getSystemPrompt(topic);
      const apiMessages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }> = [
        { role: 'system', content: systemPrompt },
        ...messages.map((m) => ({
          role: m.sender === 'user' ? ('user' as const) : ('assistant' as const),
          content: m.text,
        })),
        { role: 'user', content: `${prefix}${userText}` },
      ];

      const aiResponse = await aiService.sendMessage(apiMessages, apiKey);
      setMessages((prev) => [...prev, { sender: 'ai', text: aiResponse }]);
    } catch (error: any) {
      console.error('AI Error:', error);
      const is401 = error.message?.includes('401') || error.response?.status === 401;
      const errorMsg = is401
        ? 'Authorization failed. Your OpenRouter API key is invalid or has expired. Tap the settings gear icon to update it.'
        : 'Could not connect to AI service. Check your internet connection and try again.';

      setMessages((prev) => [...prev, { sender: 'ai', text: errorMsg }]);
    } finally {
      setIsLoading(false);
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* Header */}
      <View style={[styles.headerBar, { borderBottomColor: colors.border, backgroundColor: colors.backgroundElement }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>PetAI Assistant</Text>
        <TouchableOpacity onPress={() => setIsSettingsOpen(true)} style={styles.settingsBtn}>
          <Ionicons name="settings-outline" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Assistant Category Switcher */}
      <View style={[styles.topicTabBar, { borderBottomColor: colors.border, backgroundColor: colors.backgroundElement }]}>
        {(['vet', 'nutrition', 'training'] as const).map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => {
              setTopic(t);
              setMessages([]);
            }}
            style={[styles.topicTab, topic === t && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
          >
            <Text
              style={{
                color: topic === t ? colors.primary : colors.textSecondary,
                fontWeight: topic === t ? '700' : '600',
                fontSize: 13,
              }}
            >
              {t === 'vet' ? 'Veterinary' : t === 'nutrition' ? 'Nutrition' : 'Behavior'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Chat Messages Area */}
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.map((msg, index) => (
          <View
            key={index}
            style={[
              styles.messageBubble,
              msg.sender === 'user'
                ? [styles.userBubble, { backgroundColor: colors.primary }]
                : [styles.aiBubble, { backgroundColor: colors.backgroundElement, borderColor: colors.border }],
            ]}
          >
            <Text style={{ color: msg.sender === 'user' ? '#FFFFFF' : colors.text, fontSize: 15, lineHeight: 22 }}>
              {msg.text}
            </Text>
          </View>
        ))}

        {isLoading && (
          <View style={[styles.messageBubble, styles.aiBubble, { backgroundColor: colors.backgroundElement, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={{ color: colors.textSecondary, fontSize: 14 }}>PetAI is thinking...</Text>
          </View>
        )}
      </ScrollView>

      {/* Bottom Panel: Context and Inputs */}
      <View style={[styles.bottomPanel, { backgroundColor: colors.backgroundElement, borderTopColor: colors.border }]}>
        {/* Suggestion Chips */}
        {messages.length === 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
            {CHIPS[topic].map((chip) => (
              <TouchableOpacity
                key={chip}
                onPress={() => handleSendMessage(chip)}
                style={[styles.chipButton, { backgroundColor: colors.background, borderColor: colors.border }]}
              >
                <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>{chip}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Pet Context Selector */}
        {pets && pets.length > 0 && (
          <View style={styles.petContextBar}>
            <Text style={[styles.contextLabel, { color: colors.textSecondary }]}>Add Pet Context:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.two }}>
              {pets.map((pet) => {
                const isSelected = selectedPet?._id === pet._id;
                return (
                  <TouchableOpacity
                    key={pet._id}
                    onPress={() => setSelectedPet(isSelected ? null : pet)}
                    style={[
                      styles.petContextChip,
                      {
                        backgroundColor: isSelected ? colors.primary : colors.background,
                        borderColor: isSelected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Ionicons name="paw" size={12} color={isSelected ? '#FFFFFF' : colors.textSecondary} />
                    <Text style={{ color: isSelected ? '#FFFFFF' : colors.text, fontSize: 12, fontWeight: '600' }}>
                      {pet.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* TextInput Box */}
        <View style={styles.inputRow}>
          <TextInput
            placeholder="Ask a question..."
            placeholderTextColor={colors.textSecondary}
            value={inputText}
            onChangeText={setInputText}
            editable={!isLoading}
            style={[styles.chatInput, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]}
          />
          <TouchableOpacity
            disabled={isLoading || !inputText.trim()}
            onPress={() => handleSendMessage(inputText)}
            style={[styles.sendBtn, { backgroundColor: colors.primary }]}
          >
            <Ionicons name="send" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Settings Modal */}
      {isSettingsOpen && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: Spacing.four, zIndex: 100 }]}>
          <Card style={{ backgroundColor: colors.backgroundElement, padding: Spacing.four }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: Spacing.two }}>
              AI API Configuration
            </Text>
            <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: Spacing.four }}>
              Configure your OpenRouter API key below. You can obtain a free API key at openrouter.ai.
            </Text>

            <Input
              label="OpenRouter API Key"
              placeholder="sk-or-v1-..."
              value={customKey}
              onChangeText={setCustomKey}
              secureTextEntry
            />

            <View style={{ flexDirection: 'row', gap: Spacing.two, marginTop: Spacing.two }}>
              <Button title="Cancel" variant="secondary" onPress={() => setIsSettingsOpen(false)} style={{ flex: 1 }} />
              <Button title="Save Key" onPress={handleSaveApiKey} style={{ flex: 1 }} />
            </View>
          </Card>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  backBtn: {
    padding: Spacing.one,
  },
  settingsBtn: {
    padding: Spacing.one,
  },
  topicTabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  topicTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
  },
  messagesList: {
    padding: Spacing.four,
    gap: Spacing.three,
    flexGrow: 1,
  },
  messageBubble: {
    padding: Spacing.three,
    borderRadius: 16,
    maxWidth: '85%',
  },
  userBubble: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderBottomLeftRadius: 4,
  },
  bottomPanel: {
    padding: Spacing.three,
    borderTopWidth: 1,
  },
  chipsRow: {
    gap: Spacing.two,
    paddingBottom: Spacing.two,
  },
  chipButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  petContextBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing.two,
  },
  contextLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginRight: Spacing.two,
  },
  petContextChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
  },
  inputRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'center',
  },
  chatInput: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    fontSize: 15,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
