import { canMeasure, cleanEvent, measurePages } from '@/lib/analytics'

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST
const privacy = navigator as Navigator & { globalPrivacyControl?: boolean }

// Only the canonical production domains load the SDK. A missing deployment
// setting, blocked script or offline analytics endpoint cannot block the UI.
if (process.env.NODE_ENV === 'production' && token && host &&
    canMeasure(location.hostname, privacy.doNotTrack, privacy.globalPrivacyControl)) {
  import('posthog-js').then(({ default: posthog }) => {
    posthog.init(token, {
      api_host: host,
      defaults: '2026-08-30',
      loaded: () => measurePages(posthog),
      capture_pageview: { path: true },
      capture_pageleave: true,
      capture_performance: { web_vitals: true, web_vitals_attribution: false },
      persistence: 'sessionStorage',
      person_profiles: 'never',
      respect_dnt: true,
      disable_session_recording: true,
      advanced_disable_flags: true,
      disable_surveys: true,
      disable_product_tours: true,
      capture_heatmaps: false,
      capture_exceptions: false,
      save_campaign_params: false,
      autocapture: {
        dom_event_allowlist: ['click'],
        element_allowlist: ['button'],
        url_ignorelist: [/\/projects\/postcard-studio/],
      },
      mask_all_text: true,
      mask_all_element_attributes: true,
      mask_personal_data_properties: true,
      before_send: cleanEvent,
    })
  }).catch(() => { /* Analytics is optional. */ })
}
