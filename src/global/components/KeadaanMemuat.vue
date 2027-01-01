<template>
  <div class="memuat" role="status">
    <span class="baris" aria-hidden="true" />
    <span class="baris pendek" aria-hidden="true" />
    <p><slot /></p>
  </div>
</template>

<style scoped>
/* Menimpa gaya [role='status'] global: di sini kotak, bukan catatan bergaris. */
.memuat[role='status'] {
  max-width: 34rem;
  margin: 1rem 0;
  padding: 1.2rem 1.4rem;
  border: 0;
}
.baris {
  display: block;
  width: 80%;
  height: 18px;
  margin-bottom: 12px;
  background: var(--soft);
}
.pendek {
  width: 55%;
}
p {
  margin: 0;
  color: var(--mut);
}
</style>
