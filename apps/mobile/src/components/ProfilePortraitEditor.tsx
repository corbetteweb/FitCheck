import { useEffect, useRef, useState } from 'react';
import { Image, Modal, ScrollView, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';
import { ProfilePortrait } from './ProfilePortrait';
import { DEFAULT_PORTRAIT_FRAME, portraitFrame, type PortraitFrame, type ProfilePortrait as PortraitState } from '@/features/photos/portrait';
import { deletePhoto, resolvePhoto } from '@/features/photos/photoStore';
import { isolateProfilePortrait } from '@/features/photos/portraitService';
import { apiCall } from '@/features/api/client';
import { useSession } from '@/features/session/SessionContext';

export function ProfilePortraitEditor({ originalUri, initial, height, onSave, onClose }: { originalUri: string; initial?: PortraitState; height: number; onSave: (portrait: PortraitState) => void; onClose: () => void }) {
  const session = useSession();
  const [uri, setUri] = useState(initial?.uri);
  const [frame, setFrame] = useState<PortraitFrame>(portraitFrame(initial));
  const [busy, setBusy] = useState(false);
  const [available, setAvailable] = useState<boolean>();
  const [message, setMessage] = useState<string>();
  const alive = useRef(true);
  const temporary = useRef<string | undefined>(undefined);
  const processing = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (temporary.current) void deletePhoto(temporary.current).catch(() => undefined);
    };
  }, []);
  useEffect(() => {
    if (uri || session.status !== 'signed_in') return;
    let active = true;
    void session.authorized((token) => apiCall('/content/profile-portrait', { token })).then((body) => {
      if (!active) return;
      setAvailable(body.available === true);
      if (body.available !== true) setMessage('Portrait background removal is not available yet. Your original photo is unchanged.');
    }).catch((error) => {
      if (active) { setAvailable(false); setMessage(error instanceof Error ? error.message : 'Portrait background removal is unavailable.'); }
    });
    return () => { active = false; };
  }, [uri, session.status, session.authorized]);
  const process = async () => {
    if (processing.current) return;
    processing.current = true;
    setBusy(true); setMessage(undefined);
    try {
      const next = await session.authorized((token) => isolateProfilePortrait(originalUri, token));
      if (!alive.current) { await deletePhoto(next).catch(() => undefined); return; }
      temporary.current = next;
      setUri(next); setFrame(DEFAULT_PORTRAIT_FRAME);
    } catch (error) {
      if (alive.current) setMessage(error instanceof Error ? error.message : 'The portrait could not be processed. Your original photo is unchanged.');
    } finally {
      processing.current = false;
      if (alive.current) setBusy(false);
    }
  };
  const adjust = (change: Partial<PortraitFrame>) => setFrame((current) => portraitFrame({ ...current, ...change }));
  return <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
    <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 20, paddingTop: 48, paddingBottom: 48, gap: 16, backgroundColor: '#FBF6EB' }}>
      <View style={{ width: '100%', maxWidth: 900, alignSelf: 'center', gap: 16 }}>
        <Text accessibilityRole="header" style={{ fontSize: 24, fontWeight: '600', color: '#38202F' }}>Edit profile portrait</Text>
        <Text style={{ fontSize: 15, lineHeight: 22, color: '#38202F' }}>Keep your face, hair, and original clothing. Remove the background, then frame your face and upper torso against warm brown.</Text>
        <View style={{ height, overflow: 'hidden', borderRadius: 16, backgroundColor: '#8D7567' }}>
          {uri ? <ProfilePortrait uri={uri} frame={frame} onError={() => { setMessage('This portrait image is no longer available. Create it again from your original photo.'); setUri(undefined); }} /> : <Image source={{ uri: resolvePhoto(originalUri) }} resizeMode="cover" style={{ width: '100%', height: '100%' }} accessibilityRole="image" accessibilityLabel="Original profile photo" />}
        </View>
        {!uri ? <>
          <Text style={{ fontSize: 13, lineHeight: 20, color: '#5A4F4C' }}>Use a clear photo of just you. Background removal processes your photo on Wearence’s server. The original stays on your device.</Text>
          <Pressable accessibilityRole="button" accessibilityState={{ busy, disabled: busy || session.status !== 'signed_in' || available !== true }} disabled={busy || session.status !== 'signed_in' || available !== true} className="min-h-11 items-center justify-center rounded-full bg-primary px-5 py-3" onPress={() => void process()}><Text className="font-semibold text-primary-foreground">{busy ? 'Removing background…' : session.status === 'signed_in' && available === undefined ? 'Checking availability…' : 'Create brown-background portrait'}</Text></Pressable>
          {session.status !== 'signed_in' ? <Text style={{ color: '#5A4F4C', fontSize: 13 }}>Sign in to create a portrait. Your original photo is unchanged.</Text> : null}
        </> : <>
          <Text style={{ color: '#38202F', fontSize: 14 }}>Frame your face and upper torso. Zoom: {Math.round(frame.zoom * 100)}%</Text>
          <View className="flex-row flex-wrap gap-2">
            {[
              { label: 'Zoom out', change: { zoom: frame.zoom - 0.1 }, disabled: frame.zoom <= 1 },
              { label: 'Zoom in', change: { zoom: frame.zoom + 0.1 }, disabled: frame.zoom >= 4 },
              { label: 'Move left', change: { x: frame.x - 0.05 }, disabled: frame.x <= -1 },
              { label: 'Move right', change: { x: frame.x + 0.05 }, disabled: frame.x >= 1 },
              { label: 'Move up', change: { y: frame.y - 0.05 }, disabled: frame.y <= -1 },
              { label: 'Move down', change: { y: frame.y + 0.05 }, disabled: frame.y >= 1 },
            ].map((control) => <Pressable key={control.label} accessibilityRole="button" accessibilityLabel={control.label} accessibilityState={{ disabled: control.disabled }} disabled={control.disabled} className="min-h-11 justify-center rounded-full border border-control-border px-4 py-2" style={{ opacity: control.disabled ? 0.5 : 1 }} onPress={() => adjust(control.change)}><Text style={{ color: '#38202F' }}>{control.label}</Text></Pressable>)}
            <Pressable accessibilityRole="button" className="min-h-11 justify-center px-4 py-2" onPress={() => setFrame(DEFAULT_PORTRAIT_FRAME)}><Text style={{ color: '#38202F', textDecorationLine: 'underline' }}>Reset framing</Text></Pressable>
          </View>
          <Pressable accessibilityRole="button" className="min-h-11 items-center justify-center rounded-full bg-primary px-5 py-3" onPress={() => { if (!uri) return; temporary.current = undefined; onSave({ uri, ...frame }); }}><Text className="font-semibold text-primary-foreground">Save portrait</Text></Pressable>
        </>}
        {message ? <Text accessibilityRole="alert" className="text-sm font-semibold text-danger">{message}</Text> : null}
        <Pressable accessibilityRole="button" className="min-h-11 items-center justify-center rounded-full border border-control-border px-5 py-3" onPress={onClose}><Text style={{ color: '#38202F', fontWeight: '600' }}>Cancel</Text></Pressable>
      </View>
    </ScrollView>
  </Modal>;
}
