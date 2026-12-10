import { test, expect } from '@playwright/test';
import {
  loginAsPrimaryUser,
  captureScreenshot,
  trackPageErrors,
} from '../support/helpers.js';

test.describe('Phase 11 Global Persistent Music Player, Sync & Recommendations', () => {
  test('opens playback inside PGA from Dashboard, preserves mini-player & single iframe DOM node across route transitions, and stops on Close', async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);
    await loginAsPrimaryUser(page);

    const widget = page.getByRole('region', { name: 'Dashboard Music Widget' });
    await expect(widget).toBeVisible();
    await expect(widget).toContainText('Peaceful Piano');
    await expect(widget).toContainText('Calm Your Mind');

    // Before user starts playback, global mini-player bar stays closed
    await expect(
      page.getByRole('region', { name: 'Persistent Music Mini-Player' })
    ).toBeHidden();

    // 1. Clicking Play on Dashboard initiates playback inside PGA without external redirect
    await widget
      .getByRole('button', { name: /Play Peaceful Piano in PGA/i })
      .click();
    await expect(page).toHaveURL(/\/dashboard$/);

    const expandedDialog = page.getByRole('dialog', {
      name: 'Expanded Music Player',
    });
    await expect(expandedDialog).toBeVisible();

    const spotifyFrame = expandedDialog.locator(
      'iframe[src*="open.spotify.com/embed/playlist/37i9dQZF1DX4sWSpwq3LiO"]'
    );
    await expect(spotifyFrame).toBeVisible();

    // External link is optional (target="_blank"), never automatic
    const externalLink = expandedDialog
      .getByRole('link', { name: /Open in Spotify/i })
      .first();
    await expect(externalLink).toHaveAttribute('target', '_blank');

    // Test blocked-embed fallback + retry inside expanded player
    await expandedDialog
      .getByRole('button', { name: /Embed blocked\? Use external link/i })
      .click();
    await expect(
      expandedDialog.getByText(/embedded player could not load/i)
    ).toBeVisible();
    await expandedDialog.getByRole('button', { name: 'Retry Embed' }).click();
    await expect(spotifyFrame).toBeVisible();

    // Switch to Browse Playlists & Finder inside Expanded Player -> pick search-fallback item (no embed)
    await expandedDialog
      .getByRole('button', { name: /Browse Playlists & Finder/i })
      .click();
    const bansuriCard = expandedDialog.locator('article', {
      hasText: 'Bansuri & Gentle Indian Classical Calm',
    });
    await bansuriCard.getByRole('button', { name: 'Select Playlist' }).click();
    await expect(
      expandedDialog.getByText('Playback unavailable inside PGA for this playlist.')
    ).toBeVisible();
    await expect(
      expandedDialog.getByRole('button', { name: 'Playlist Details' })
    ).toBeVisible();
    await expect(expandedDialog).not.toContainText('Now Playing');
    await expect(page).toHaveURL(/\/dashboard$/);

    // Browse to Deep Focus -> YouTube Lofi Girl (supports enablejsapi Play/Pause control)
    await expandedDialog
      .getByRole('button', { name: /Browse Playlists & Finder/i })
      .click();
    await expandedDialog.getByRole('tab', { name: 'Deep Focus' }).click();
    const lofiCard = expandedDialog.locator('article', {
      hasText: 'Lofi Girl — Beats to Relax / Study To',
    });
    await lofiCard.getByRole('button', { name: 'Select Playlist' }).click();

    const ytFrame = expandedDialog.locator(
      'iframe[src*="youtube.com/embed/jfKfPfyJRdk"]'
    );
    await expect(ytFrame).toBeVisible();
    await expect(ytFrame).toHaveAttribute('src', /enablejsapi=1/);

    await captureScreenshot(page, testInfo, 'global-expanded-youtube-player');

    // Minimize expanded drawer -> compact Persistent Mini-Player stays visible
    await expandedDialog
      .getByRole('button', { name: 'Minimize expanded player' })
      .click();
    await expect(expandedDialog).toBeHidden();

    const miniPlayer = page.getByRole('region', {
      name: 'Persistent Music Mini-Player',
    });
    await expect(miniPlayer).toBeVisible();
    await expect(miniPlayer).toContainText('Lofi Girl — Beats to Relax / Study To');
    await expect(miniPlayer).toContainText('YouTube');
    // YouTube supports mini-player Play/Pause toggle cleanly
    await expect(
      miniPlayer.getByRole('button', { name: /Play YouTube track|Pause playback/i })
    ).toBeVisible();

    // Mark the single mounted iframe DOM node so we prove zero remounts & zero duplicates across route transitions
    const expectedMarker = await page.evaluate(() => {
      const frames = document.querySelectorAll(
        'aside[aria-label="Global Music Player"] iframe'
      );
      if (frames.length !== 1) return -1;
      const marker = Math.floor(Math.random() * 1_000_000) + 1;
      frames[0].__pgaPersistentIframeMarker = marker;
      return marker;
    });
    expect(expectedMarker).toBeGreaterThan(0);

    // 2 & 3. Navigate across pages and verify mini-player persists + iframe DOM node never remounts
    const sidebar = page.getByRole('complementary', { name: 'Primary Navigation' });
    for (const label of [
      'Take a Break',
      'My Space',
      'My Goals',
      'AI Companion',
      'Settings',
      'Dashboard',
    ]) {
      await sidebar.getByRole('button', { name: label }).click();
      await expect(miniPlayer).toBeVisible();
      await expect(page.locator('iframe')).toHaveCount(1);

      const currentMarker = await page.evaluate(() => {
        const frame = document.querySelector(
          'aside[aria-label="Global Music Player"] iframe'
        );
        return frame ? frame.__pgaPersistentIframeMarker : null;
      });
      expect(currentMarker).toBe(expectedMarker);
    }

    await captureScreenshot(page, testInfo, 'dashboard-with-persistent-mini-player');

    // 5. Next / Previous playlist controls behave honestly per provider
    await miniPlayer.getByRole('button', { name: 'Next playlist' }).click();
    await expect(miniPlayer).toContainText('Deep Focus');
    await expect(miniPlayer).toContainText('Spotify');
    // Spotify does not expose remote Play/Pause API without OAuth -> no fake Play/Pause button
    await expect(
      miniPlayer.getByRole('button', { name: /Play YouTube track|Pause playback/i })
    ).toHaveCount(0);
    await expect(
      miniPlayer.getByRole('button', { name: 'Open player controls' })
    ).toBeVisible();

    await miniPlayer.getByRole('button', { name: 'Previous playlist' }).click();
    await expect(miniPlayer).toContainText('Lofi Girl — Beats to Relax / Study To');

    // 6. Closing the player removes mini-player and unmounts iframe (stops playback)
    await miniPlayer.getByRole('button', { name: 'Close music player' }).click();
    await expect(miniPlayer).toBeHidden();
    await expect(page.locator('iframe')).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test('shares active playlist and recommendation state across Dashboard and Take a Break with reload persistence', async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);
    await loginAsPrimaryUser(page);

    const sidebar = page.getByRole('complementary', { name: 'Primary Navigation' });
    await sidebar.getByRole('button', { name: 'Take a Break' }).click();
    await expect(page).toHaveURL(/\/break$/);

    const musicSection = page.getByRole('region', {
      name: 'Curated Music and Soundscapes',
    });
    await expect(musicSection).toBeVisible();

    // Smart recommendation mappings
    const moodSelect = page.locator('#music-rec-mood');
    const activitySelect = page.locator('#music-rec-activity');
    const intentionSelect = page.locator('#music-rec-intention');

    await intentionSelect.selectOption('');
    await moodSelect.selectOption('stressed');
    await activitySelect.selectOption('breathing');
    await expect(musicSection).toContainText('Suggested: Calm Your Mind');

    await moodSelect.selectOption('sad');
    await activitySelect.selectOption('journaling');
    await expect(musicSection).toContainText('Suggested: Boost Your Mood');

    await moodSelect.selectOption('calm');
    await activitySelect.selectOption('studying');
    await expect(musicSection).toContainText('Suggested: Deep Focus');

    await moodSelect.selectOption('tired');
    await activitySelect.selectOption('resting');
    await expect(musicSection).toContainText('Suggested: Sleep & Relax');

    await moodSelect.selectOption('energetic');
    await activitySelect.selectOption('moving');
    await expect(musicSection).toContainText('Suggested: Get Energised');

    // Select Beast Mode in Take a Break -> syncs to Global Persistent Player (single iframe globally)
    const beastCard = musicSection
      .locator('.grid > div', { hasText: 'Beast Mode' })
      .first();
    await beastCard.getByRole('button', { name: 'Load Playlist' }).click();

    await expect(musicSection).toContainText('Active: Beast Mode');
    await expect(musicSection).toContainText('Active in Global Persistent Player');
    // Only 1 iframe globally inside GlobalMusicPlayer (no duplicate iframe inside TakeBreak section)
    await expect(musicSection.locator('iframe')).toHaveCount(0);
    await expect(page.locator('iframe')).toHaveCount(1);

    const miniPlayer = page.getByRole('region', {
      name: 'Persistent Music Mini-Player',
    });
    await expect(miniPlayer).toContainText('Beast Mode');

    await captureScreenshot(page, testInfo, 'take-a-break-synced-global-player');

    // Reload Take a Break -> selection, mood/activity inputs, and global player remain synced
    await page.reload();
    await expect(musicSection).toContainText('Active: Beast Mode', {
      timeout: 15_000,
    });
    await expect(moodSelect).toHaveValue('energetic');
    await expect(activitySelect).toHaveValue('moving');
    await expect(miniPlayer).toContainText('Beast Mode');

    // Switch back to Dashboard -> widget matches Beast Mode
    await sidebar.getByRole('button', { name: 'Dashboard' }).click();
    const widget = page.getByRole('region', { name: 'Dashboard Music Widget' });
    await expect(widget).toContainText('Beast Mode');
    await expect(widget).toContainText('Get Energised');

    // Clean up: close player
    await miniPlayer.getByRole('button', { name: 'Close music player' }).click();
    await expect(miniPlayer).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('displays AI Companion contextual suggestion pill and preserves mobile navigation without overlap at 390x844', async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);
    await loginAsPrimaryUser(page);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/companion');
    await expect(page).toHaveURL(/\/companion$/);

    await page.route('**/api/companion/chat', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          reply:
            'Take one slow breath in and out. Let us take things one calm step at a time.',
          mode: 'emotional_support',
          provider: 'gemini',
          contextUsed: [],
        }),
      });
    });

    await page
      .getByLabel('Message AI Companion')
      .fill('I am feeling very stressed and anxious right now.');
    await page.getByRole('button', { name: 'Send message' }).click();

    await expect(
      page.getByText('Would you like to listen to something calming?')
    ).toBeVisible({ timeout: 15_000 });

    // Clicking Listen activates the single Global Persistent Player cleanly
    await page.getByRole('button', { name: /Listen \(Calm Your Mind\)/i }).click();
    const expandedDialog = page.getByRole('dialog', {
      name: 'Expanded Music Player',
    });
    await expect(expandedDialog).toBeVisible();
    await expect(expandedDialog).toContainText('Peaceful Piano');
    await expect(page.locator('iframe')).toHaveCount(1);

    await expandedDialog
      .getByRole('button', { name: 'Minimize expanded player' })
      .click();

    const miniPlayer = page.getByRole('region', {
      name: 'Persistent Music Mini-Player',
    });
    await expect(miniPlayer).toBeVisible();
    await captureScreenshot(page, testInfo, 'mobile-companion-persistent-mini-player');

    // Verify mobile hamburger navigation drawer sits above mini-player and works cleanly
    await page.getByRole('button', { name: 'Open navigation menu' }).click();
    const mobileNav = page.getByRole('dialog', { name: 'Mobile navigation' });
    await expect(mobileNav).toBeVisible();
    await mobileNav.getByRole('button', { name: 'Take a Break' }).click();
    await expect(page).toHaveURL(/\/break$/);
    await expect(miniPlayer).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(2);

    await captureScreenshot(page, testInfo, 'mobile-take-a-break-mini-player');
    await miniPlayer.getByRole('button', { name: 'Close music player' }).click();
    expect(errors).toEqual([]);
  });

  test('verifies every one of the 15 curated playlists across all 5 categories renders its embed or clear fallback honestly', async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);
    await loginAsPrimaryUser(page);

    const EXPECTED_PLAYLISTS = [
      // Calm Your Mind
      { category: 'Calm Your Mind', title: 'Peaceful Piano', embedSnippet: 'open.spotify.com/embed/playlist/37i9dQZF1DX4sWSpwq3LiO' },
      { category: 'Calm Your Mind', title: 'Bansuri & Gentle Indian Classical Calm', embedSnippet: null },
      { category: 'Calm Your Mind', title: 'Ambient Relaxation', embedSnippet: 'open.spotify.com/embed/playlist/37i9dQZF1DX3Ogo9pFvBkY' },
      // Deep Focus
      { category: 'Deep Focus', title: 'Lofi Girl — Beats to Relax / Study To', embedSnippet: 'youtube.com/embed/jfKfPfyJRdk' },
      { category: 'Deep Focus', title: 'Deep Focus', embedSnippet: 'open.spotify.com/embed/playlist/37i9dQZF1DWZeKCadgRdKQ' },
      { category: 'Deep Focus', title: 'Lofi Beats', embedSnippet: 'open.spotify.com/embed/playlist/37i9dQZF1DWWQRwui0ExPn' },
      // Boost Your Mood
      { category: 'Boost Your Mood', title: 'Mood Booster', embedSnippet: 'open.spotify.com/embed/playlist/37i9dQZF1DX3rxVfibe1L0' },
      { category: 'Boost Your Mood', title: 'Feel-Good Indie & Acoustic Mix', embedSnippet: null },
      { category: 'Boost Your Mood', title: 'Happy Hits!', embedSnippet: 'open.spotify.com/embed/playlist/37i9dQZF1DXdPec7aLTmlC' },
      // Sleep & Relax
      { category: 'Sleep & Relax', title: 'Sleep', embedSnippet: 'open.spotify.com/embed/playlist/37i9dQZF1DWZd79rJ6a7lp' },
      { category: 'Sleep & Relax', title: 'Lofi Girl — Beats to Sleep / Chill To', embedSnippet: 'youtube.com/embed/rUxyKA_-grg' },
      { category: 'Sleep & Relax', title: 'Soft Monsoon Rain & Night Ambience', embedSnippet: null },
      // Get Energised
      { category: 'Get Energised', title: 'Beast Mode', embedSnippet: 'open.spotify.com/embed/playlist/37i9dQZF1DX76Wlfdnj7AP' },
      { category: 'Get Energised', title: 'Gym Hits', embedSnippet: 'open.spotify.com/embed/playlist/37i9dQZF1DXdxcBWuJkbcy' },
      { category: 'Get Energised', title: 'Lofi Girl Synthwave — Beats to Chill / Game To', embedSnippet: 'youtube.com/embed/4xDzrJKXOOY' },
    ];

    const widget = page.getByRole('region', { name: 'Dashboard Music Widget' });
    await widget.getByRole('button', { name: 'Browse Music' }).click();

    const expandedDialog = page.getByRole('dialog', {
      name: 'Expanded Music Player',
    });
    await expect(expandedDialog).toBeVisible();

    for (const item of EXPECTED_PLAYLISTS) {
      await expandedDialog
        .getByRole('button', { name: /Browse Playlists & Finder/i })
        .click();
      await expandedDialog.getByRole('tab', { name: item.category }).click();
      await expect(expandedDialog).toContainText('3 playlist(s)');

      const card = expandedDialog
        .locator('article', {
          has: page.getByRole('heading', { name: item.title, exact: true }),
        })
        .first();
      await expect(card).toBeVisible();
      await card.getByRole('button', { name: /Select Playlist|Active Playlist/i }).click();

      // Should stay inside Expanded Player without external redirect
      await expect(page).toHaveURL(/\/dashboard$/);

      if (item.embedSnippet) {
        const frame = expandedDialog.locator('iframe');
        await expect(frame).toHaveCount(1);
        await expect(frame).toHaveAttribute('src', new RegExp(item.embedSnippet));
        await expect(
          expandedDialog.getByText('Playback unavailable inside PGA for this playlist.')
        ).toBeHidden();
      } else {
        await expect(expandedDialog.locator('iframe')).toHaveCount(0);
        await expect(
          expandedDialog.getByText('Playback unavailable inside PGA for this playlist.')
        ).toBeVisible();
        await expect(expandedDialog).not.toContainText('Now Playing');
      }
    }

    // Specifically inspect Sleep & Relax -> Sleep screenshot in expanded global player
    await expandedDialog
      .getByRole('button', { name: /Browse Playlists & Finder/i })
      .click();
    await expandedDialog.getByRole('tab', { name: 'Sleep & Relax' }).click();
    const sleepCard = expandedDialog
      .locator('article', {
        has: page.getByRole('heading', { name: 'Sleep', exact: true }),
      })
      .first();
    await sleepCard.getByRole('button', { name: /Select Playlist|Active Playlist/i }).click();
    await expect(
      expandedDialog.locator(
        'iframe[src*="open.spotify.com/embed/playlist/37i9dQZF1DWZd79rJ6a7lp"]'
      )
    ).toBeVisible();
    await captureScreenshot(page, testInfo, 'sleep-spotify-embed-verified');

    await expandedDialog
      .getByRole('button', { name: 'Close expanded player' })
      .click();
    expect(errors).toEqual([]);
  });
});
