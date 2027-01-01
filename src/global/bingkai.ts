import type { Component } from 'vue'
import type { RouteRecordRaw } from 'vue-router'

/** Membungkus tiap rute berhalaman dengan app.vue milik modulnya; pengalihan dibiarkan. */
export const bingkai = (app: Component, rute: RouteRecordRaw[]): RouteRecordRaw[] =>
  rute.map((r) =>
    r.component ? { path: r.path, component: app, children: [{ ...r, path: '' }] } : r,
  )
