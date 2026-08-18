import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text, ScrollView, Switch, TouchableOpacity, Image, Alert, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { petService } from '../../services/pet.service';
import { Colors, Spacing } from '../../constants/theme';
import { useColorScheme } from 'react-native';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function EditPetScreen() {
  const router = useRouter();
  const searchParams = useLocalSearchParams();
  const petId = (searchParams.id as string) || '';
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [type, setType] = useState('');
  const [breed, setBreed] = useState('');
  const [age, setAge] = useState('');
  const [weight, setWeight] = useState('');
  const [gender, setGender] = useState('Male');
  const [vaccinated, setVaccinated] = useState(false);
  const [dewormed, setDewormed] = useState(false);
  const [description, setDescription] = useState('');
  const [medicalNotes, setMedicalNotes] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);

  // Fetch Existing Pet Data
  const { data: pet, isLoading: isFetching } = useQuery({
    queryKey: ['petDetails', petId],
    queryFn: () => petService.getPets({ ownerId: undefined }).then(pets => pets.find(p => p._id === petId) || null),
    enabled: !!petId,
  });

  // Populate States when loaded
  useEffect(() => {
    if (pet) {
      setName(pet.name || '');
      setType(pet.type || '');
      setBreed(pet.breed || '');
      setAge(String(pet.age || ''));
      setWeight(String(pet.weight || ''));
      setGender(pet.gender || 'Male');
      setVaccinated(!!pet.vaccinated);
      setDewormed(!!pet.dewormed);
      setDescription(pet.description || '');
      setMedicalNotes(pet.medicalNotes || '');
    }
  }, [pet]);

  const selectImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Permission is required to access your photo library.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImageUri(result.assets[0].uri);
    }
  };

  const updatePetMutation = useMutation({
    mutationFn: (formData: FormData) => petService.updatePet(petId, formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userPets'] });
      queryClient.invalidateQueries({ queryKey: ['petDetails', petId] });
      Alert.alert('Success', 'Pet profile updated successfully!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: (err: any) => {
      Alert.alert('Error', err.userFriendlyMessage || 'Failed to update pet profile.');
    },
  });

  const handleSave = () => {
    if (!name || !type || !breed || !age || !weight) {
      Alert.alert('Required Fields', 'Please fill in Name, Species, Breed, Age, and Weight.');
      return;
    }

    const formData = new FormData();
    formData.append('name', name);
    formData.append('type', type);
    formData.append('breed', breed);
    formData.append('age', age);
    formData.append('weight', weight);
    formData.append('gender', gender);
    formData.append('vaccinated', String(vaccinated));
    formData.append('dewormed', String(dewormed));
    formData.append('description', description);
    formData.append('medicalNotes', medicalNotes);

    if (imageUri) {
      const uriParts = imageUri.split('/');
      const filename = uriParts[uriParts.length - 1];
      const fileType = filename.split('.').pop();

      formData.append('photo', {
        uri: Platform.OS === 'ios' ? imageUri.replace('file://', '') : imageUri,
        name: filename,
        type: `image/${fileType === 'jpg' ? 'jpeg' : fileType}`,
      } as any);
    }

    updatePetMutation.mutate(formData);
  };

  if (isFetching) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* Header bar */}
      <View style={[styles.headerBar, { borderBottomColor: colors.border, backgroundColor: colors.backgroundElement }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Edit Pet Profile</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Photo Picker */}
        <View style={styles.photoContainer}>
          <TouchableOpacity onPress={selectImage} activeOpacity={0.8} style={styles.photoFrame}>
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.photoImage} />
            ) : pet?.photo ? (
              <Image source={{ uri: pet.photo }} style={styles.photoImage} />
            ) : (
              <View style={[styles.photoPlaceholder, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
                <Ionicons name="camera" size={32} color={colors.textSecondary} />
                <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: Spacing.one, fontWeight: '500' }}>
                  Change Photo
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Inputs */}
        <Input label="Pet's Name" placeholder="Buddy" value={name} onChangeText={setName} />
        
        <View style={styles.row}>
          <Input label="Species / Type" placeholder="Dog" value={type} onChangeText={setType} style={{ flex: 1, marginRight: Spacing.two }} />
          <Input label="Breed" placeholder="Golden Retriever" value={breed} onChangeText={setBreed} style={{ flex: 1 }} />
        </View>

        <View style={styles.row}>
          <Input label="Age (Years)" placeholder="2" value={age} onChangeText={setAge} keyboardType="numeric" style={{ flex: 1, marginRight: Spacing.two }} />
          <Input label="Weight (Kg)" placeholder="12.5" value={weight} onChangeText={setWeight} keyboardType="numeric" style={{ flex: 1 }} />
        </View>

        {/* Gender Selection */}
        <Text style={[styles.switchLabel, { color: colors.textSecondary }]}>Gender</Text>
        <View style={styles.genderContainer}>
          {['Male', 'Female'].map((g) => (
            <TouchableOpacity
              key={g}
              onPress={() => setGender(g)}
              style={[
                styles.genderButton,
                {
                  backgroundColor: gender === g ? colors.primary : colors.backgroundElement,
                  borderColor: gender === g ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ color: gender === g ? '#FFFFFF' : colors.text, fontWeight: '600' }}>{g}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Health Switches */}
        <View style={[styles.switchRow, { borderBottomColor: colors.border }]}>
          <View>
            <Text style={[styles.switchTitle, { color: colors.text }]}>Vaccination Status</Text>
            <Text style={[styles.switchSubtitle, { color: colors.textSecondary }]}>Is this pet fully vaccinated?</Text>
          </View>
          <Switch value={vaccinated} onValueChange={setVaccinated} trackColor={{ true: colors.primary }} />
        </View>

        <View style={[styles.switchRow, { borderBottomColor: colors.border }]}>
          <View>
            <Text style={[styles.switchTitle, { color: colors.text }]}>Dewormed Status</Text>
            <Text style={[styles.switchSubtitle, { color: colors.textSecondary }]}>Has this pet been dewormed recently?</Text>
          </View>
          <Switch value={dewormed} onValueChange={setDewormed} trackColor={{ true: colors.primary }} />
        </View>

        <Input label="About Pet (Description)" placeholder="Friendly, loves children..." value={description} onChangeText={setDescription} />
        <Input label="Medical Notes / Health Conditions" placeholder="No major ailments..." value={medicalNotes} onChangeText={setMedicalNotes} style={{ marginBottom: Spacing.five }} />

        <Button title="Save Changes" onPress={handleSave} isLoading={updatePetMutation.isPending} />
      </ScrollView>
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
  scrollContent: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
  },
  photoContainer: {
    alignItems: 'center',
    marginBottom: Spacing.four,
  },
  photoFrame: {
    width: 110,
    height: 110,
    borderRadius: 55,
    overflow: 'hidden',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  photoPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 55,
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  row: {
    flexDirection: 'row',
  },
  genderContainer: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginBottom: Spacing.four,
  },
  genderButton: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: Spacing.one,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
    marginBottom: Spacing.three,
  },
  switchTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  switchSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
});
