import { supabase } from './supabaseClient';
import { vocabProgressService, VocabProgress } from './vocabProgressService';
import { storageService } from './storageService';

export interface CloudAccountInfo {
  id: string;
  email: string;
  username: string;
  lastSyncedAt: string | null;
}

let pushTimer: ReturnType<typeof setTimeout> | null = null;

function mergeVocabProgress(
  localMap: Record<string, VocabProgress>,
  cloudMap: Record<string, VocabProgress>
): Record<string, VocabProgress> {
  const merged: Record<string, VocabProgress> = { ...cloudMap };
  for (const [id, localItem] of Object.entries(localMap)) {
    const cloudItem = merged[id];
    if (!cloudItem || (localItem.lastSeenAt || 0) >= (cloudItem.lastSeenAt || 0)) {
      merged[id] = localItem;
    }
  }
  return merged;
}

export const cloudSyncService = {
  async getCurrentAccount(): Promise<CloudAccountInfo | null> {
    const { data } = await supabase.auth.getUser();
    const user = data?.user;
    if (!user) return null;

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('username, updated_at')
      .eq('id', user.id)
      .maybeSingle();

    return {
      id: user.id,
      email: user.email || '',
      username: profile?.username || (user.user_metadata?.username as string) || 'Learner',
      lastSyncedAt: profile?.updated_at || null,
    };
  },

  async signUp(username: string, email: string, password: string): Promise<{ needsEmailConfirm: boolean }> {
    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanUsername.length < 3) {
      throw new Error('نام کاربری باید حداقل ۳ کاراکتر باشد.');
    }
    if (!/^[a-z0-9_.-]+$/.test(cleanUsername)) {
      throw new Error('نام کاربری فقط می‌تواند شامل حروف انگلیسی، اعداد و _ یا - باشد.');
    }
    if (password.length < 6) {
      throw new Error('رمز عبور باید حداقل ۶ کاراکتر باشد.');
    }

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: { username: cleanUsername },
      },
    });

    if (error) {
      throw new Error(error.message);
    }

    if (data.user && data.session) {
      storageService.updateUser({ name: cleanUsername });
      await this.pushToCloud(data.user.id, cleanUsername, cleanEmail);
      return { needsEmailConfirm: false };
    }

    return { needsEmailConfirm: true };
  },

  async signIn(identifier: string, password: string): Promise<void> {
    const clean = identifier.trim();
    let email = clean;

    if (!clean.includes('@')) {
      const { data: resolvedEmail, error: rpcError } = await supabase.rpc('get_email_by_username', {
        p_username: clean.toLowerCase(),
      });
      if (rpcError || !resolvedEmail) {
        throw new Error('نام کاربری پیدا نشد.');
      }
      email = resolvedEmail as string;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.toLowerCase(),
      password,
    });

    if (error || !data.user) {
      throw new Error(error?.message || 'نام کاربری یا رمز عبور اشتباه است.');
    }

    await this.pullAndMerge(data.user.id);
    await this.pushToCloud(data.user.id);
  },

  async sendPasswordReset(email: string): Promise<void> {
    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo,
    });
    if (error) {
      throw new Error(error.message);
    }
  },

  async updatePassword(newPassword: string): Promise<void> {
    if (newPassword.length < 6) {
      throw new Error('رمز عبور جدید باید حداقل ۶ کاراکتر باشد.');
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      throw new Error(error.message);
    }
  },

  async signOut(): Promise<void> {
    if (pushTimer) {
      clearTimeout(pushTimer);
      pushTimer = null;
    }
    try {
      await this.pushToCloud();
    } catch {
      // Ignore push errors if offline during sign-out
    }
    await supabase.auth.signOut();
    localStorage.removeItem('te_vocab_progress');
    localStorage.removeItem('type_english_user');
    localStorage.removeItem('type_english_progress');
    localStorage.removeItem('type_english_words');
    localStorage.removeItem('type_english_mistakes');
  },

  async pullAndMerge(userId: string): Promise<void> {
    const { data: profile, error } = await supabase
      .from('user_profiles')
      .select('username, user_settings, vocab_progress')
      .eq('id', userId)
      .maybeSingle();

    if (error || !profile) return;

    const localVocab = vocabProgressService.getAllProgress();
    const cloudVocab = (profile.vocab_progress || {}) as Record<string, VocabProgress>;
    const mergedVocab = mergeVocabProgress(localVocab, cloudVocab);
    vocabProgressService.saveProgress(mergedVocab);

    if (profile.user_settings) {
      const current = storageService.getUser();
      const cloudUser = profile.user_settings as Partial<typeof current>;
      storageService.updateUser({
        name: profile.username || cloudUser.name || current.name,
        dailyGoalMinutes: cloudUser.dailyGoalMinutes ?? current.dailyGoalMinutes,
        settings: {
          ...current.settings,
          ...(cloudUser.settings || {}),
          reviewRolloverHour:
            cloudUser.settings?.reviewRolloverHour ?? current.settings.reviewRolloverHour ?? 4,
          hasSeenOnboarding:
            cloudUser.settings?.hasSeenOnboarding ?? current.settings.hasSeenOnboarding,
        },
      });
    } else if (profile.username) {
      storageService.updateUser({ name: profile.username });
    }
  },

  async pushToCloud(userId?: string, overrideUsername?: string, overrideEmail?: string): Promise<void> {
    let uid = userId;
    let email = overrideEmail;
    let metaUsername: string | undefined;

    if (!uid) {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      uid = data.user.id;
      email = data.user.email || '';
      metaUsername = data.user.user_metadata?.username as string | undefined;
    }

    const user = storageService.getUser();
    const localVocab = vocabProgressService.getAllProgress();

    // Always merge with latest cloud vocab_progress before upserting so one device never overwrites another
    let mergedVocab = localVocab;
    const { data: existing } = await supabase
      .from('user_profiles')
      .select('vocab_progress')
      .eq('id', uid)
      .maybeSingle();

    if (existing?.vocab_progress) {
      mergedVocab = mergeVocabProgress(localVocab, existing.vocab_progress as Record<string, VocabProgress>);
      vocabProgressService.saveProgress(mergedVocab);
    }

    const { error } = await supabase.from('user_profiles').upsert(
      {
        id: uid,
        username: (overrideUsername || metaUsername || user.name || 'learner').toLowerCase(),
        email: email || '',
        user_settings: {
          name: user.name,
          dailyGoalMinutes: user.dailyGoalMinutes,
          settings: {
            ...user.settings,
            reviewRolloverHour: user.settings.reviewRolloverHour ?? 4,
          },
        },
        vocab_progress: mergedVocab,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

    if (error) {
      throw new Error(error.message);
    }
  },

  scheduleAutoPush(): void {
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      pushTimer = null;
      this.pushToCloud().catch(() => {});
    }, 300);
  },
};
