<script setup lang="ts">
import { t } from '~/i18n'
</script>

<template>
  <div p4 mt2 op80>
    {{ t('join-community') }}
  </div>
  <div flex>
    <a
      square-btn mx2 flex-gap-1
      href="https://diuci.com/"
      target="_blank"
    >
      <div i-carbon-home />
      {{ t('our-site') }}
    </a>
    <a
      square-btn mx2 flex-gap-1
      href="https://lian.diuci.com/"
      target="_blank"
    >
      <div i-carbon-flow-activity />
      连词成句
    </a>
    <a
      square-btn mx2 flex-gap-1
      href="https://handle.diuci.com/cards/"
      target="_blank"
    >
      <div i-carbon-book />
      字词卡
    </a>
    <a
      square-btn mx2 flex-gap-1
      href="https://handle.diuci.com/packs/"
      target="_blank"
    >
      <div i-carbon-categories />
      主题词包
    </a>
    <a
      square-btn mx2 flex-gap-1
      href="mailto:hi@diuci.com"
    >
      <div i-carbon-email />
      {{ t('report-issue') }}
    </a>
  </div>
</template>
