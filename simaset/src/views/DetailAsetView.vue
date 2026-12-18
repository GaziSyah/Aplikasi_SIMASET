<template>
  <div class="page-section">
    <!-- Tombol Kembali ke Halaman Asal (Daftar Aset atau Riwayat Peminjaman) -->
    <div>
      <button type="button" class="back-link" @click="kembaliKeHalamanAsal">
        &larr; {{ teksTombolKembali }}
      </button>
    </div>

    <!-- State Jika ID Aset Tidak Ditemukan di Store -->
    <DsCard v-if="!aset" variant="outlined" class="loading-state">
      <p class="font-semibold" style="color:#0f172a; margin-bottom:6px;">
        Data aset tidak ditemukan
      </p>
      <p style="margin-bottom:16px;">
        Aset dengan kode "{{ route.params.id }}" tidak tersedia atau sudah dihapus.
      </p>
      <DsButton variant="primary" size="medium" @click="kembaliKeHalamanAsal">
        {{ teksTombolKembali }}
      </DsButton>
    </DsCard>

    <!-- Konten Utama Detail Aset -->
    <template v-else>
      <!-- Kartu Header Aset -->
      <DsCard variant="outlined" class="detail-header-card">
        <div class="detail-header-left">
          <div class="detail-thumb"></div>
          <div>
            <div class="detail-title-row">
              <h2 class="detail-aset-name">{{ aset.nama }}</h2>
              <span :class="['status-pill', warnaStatus(aset.status)]">
                • {{ labelStatus(aset.status) }}
              </span>
            </div>
            <p class="detail-aset-meta">
              {{ aset.id }} &bull; {{ aset.kategori }}
            </p>
          </div>
        </div>

        <div class="detail-header-actions">
          <!-- Tombol Edit Aset (Khusus Admin 1 / admin_aset & Superadmin) -->
          <DsButton
            v-if="bisaKelolaAset"
            variant="secondary"
            size="medium"
            @click="router.push({ path: `/aset/${aset.id}/edit`, query: route.query })"
          >
            Edit Aset
          </DsButton>

          <!-- Tombol Perbaikan (Khusus Admin 1 / admin_aset & Superadmin saat status Tersedia atau sedang Maintenance) -->
          <DsButton
            v-if="bisaKelolaAset && aset.status !== 'Dipinjam'"
            variant="primary"
            size="medium"
            @click="bukaModalMulaiPerbaikan"
          >
            Perbaikan
          </DsButton>

          <!-- Tombol Selesai Perbaikan (Khusus Admin 1 / admin_aset & Superadmin saat status Maintenance) -->
          <DsButton
            v-if="bisaKelolaAset && aset.status === 'Perbaikan'"
            variant="success"
            size="medium"
            @click="bukaModalSelesaiPerbaikan"
          >
            Selesai Perbaikan
          </DsButton>

          <!-- Tombol Kembalikan Aset (Khusus Admin 2 / admin_pinjam & Superadmin saat status Dipinjam) -->
          <DsButton
            v-if="bisaKelolaPeminjaman && aset.status === 'Dipinjam' && transaksiAktif"
            variant="success"
            size="medium"
            @click="bukaModalKembali"
          >
            Kembalikan Aset
          </DsButton>

          <!-- Tombol Pinjamkan Aset (Khusus Admin 2 / admin_pinjam & Superadmin, nonaktif jika bukan Tersedia) -->
          <DsButton
            v-if="bisaKelolaPeminjaman"
            variant="primary"
            size="medium"
            :disabled="aset.status !== 'Tersedia'"
            @click="bukaModalPinjam"
          >
            Pinjamkan Aset
          </DsButton>
        </div>
      </DsCard>

      <!-- Banner Peringatan Jika Peminjaman Aktif Melewati Estimasi Kembali -->
      <div v-if="transaksiAktifTerlambat" class="overdue-detail-banner">
        <strong>Perhatian — Peminjaman Melewati Estimasi Kembali:</strong>
        Aset ini sedang dipinjam oleh <strong>{{ transaksiAktif.namaPeminjam }}</strong> ({{ transaksiAktif.divisi }}) dengan batas estimasi kembali
        <strong>{{ formatTanggal(transaksiAktif.estimasiKembali) }}</strong>.
      </div>

      <!-- Banner Info Jika Aset Sedang Dalam Status Maintenance / Perbaikan -->
      <div v-if="aset.status === 'Perbaikan'" class="overdue-detail-banner">
        <strong>Aset Sedang Dalam Perbaikan (Maintenance):</strong>
        Aset ini sementara dikunci dan tidak dapat dipinjamkan.
        <template v-if="maintenanceAktif">
          <span> Kendala/Tindakan: <strong>{{ maintenanceAktif.keperluan }}</strong></span>
          <span v-if="punyaEstimasiKembali(maintenanceAktif)">
            &bull; Estimasi selesai: <strong>{{ formatTanggal(maintenanceAktif.estimasiKembali) }}</strong>
          </span>
        </template>
      </div>

      <!-- Notifikasi Sukses Peminjaman / Pengembalian / Perbaikan -->
      <div
        v-if="pesanSukses"
        class="status-pill status-pill--green"
        style="border-radius:8px; padding:10px 14px;"
      >
        {{ pesanSukses }}
      </div>

      <!-- Grid 2 Kolom: Informasi & Spesifikasi (Kiri) + Riwayat Peminjaman & Maintenance (Kanan) -->
      <div class="detail-bottom-grid">
        <!-- Kolom Kiri: Informasi & Spesifikasi -->
        <DsCard variant="outlined" class="detail-panel">
          <h3 class="detail-panel-title">Informasi &amp; Spesifikasi</h3>

          <div class="spec-list">
            <div class="spec-row">
              <span class="spec-label">Kode Aset</span>
              <span class="spec-value">{{ aset.id }}</span>
            </div>
            <div class="spec-row">
              <span class="spec-label">Nomor Seri</span>
              <span class="spec-value">{{ aset.nomorSeri || '-' }}</span>
            </div>
            <div class="spec-row">
              <span class="spec-label">Kategori</span>
              <span class="spec-value">{{ aset.kategori }}</span>
            </div>
            <div class="spec-row">
              <span class="spec-label">Lokasi Penyimpanan</span>
              <span class="spec-value">{{ aset.lokasi }}</span>
            </div>
            <div class="spec-row">
              <span class="spec-label">Tanggal Pembelian</span>
              <span class="spec-value">{{ formatTanggal(aset.tanggalBeli) }}</span>
            </div>
            <div class="spec-row">
              <span class="spec-label">Kondisi Fisik</span>
              <span class="spec-value">{{ aset.kondisi || 'Baik' }}</span>
            </div>
          </div>

          <div class="catatan-box">
            <div class="catatan-title">Catatan Spesifik :</div>
            <p class="catatan-text">
              {{ aset.keterangan || 'Belum ada catatan spesifikasi tambahan untuk aset ini.' }}
            </p>
          </div>
        </DsCard>

        <!-- Kolom Kanan: Riwayat Peminjaman & Maintenance Aset Ini -->
        <DsCard variant="outlined" class="detail-panel" style="padding:0; overflow:hidden;">
          <div style="padding:20px 20px 14px 20px;">
            <h3 class="detail-panel-title" style="margin:0;">Riwayat Peminjaman &amp; Perbaikan Aset Ini</h3>
          </div>

          <div v-if="riwayatAsetIni.length === 0" class="loading-state" style="padding:28px 20px;">
            <p style="margin:0; font-size:0.84rem;">
              Belum ada riwayat peminjaman atau perbaikan untuk aset ini.
            </p>
          </div>

          <div v-else class="table-responsive">
            <table class="data-table detail-history-table">
              <thead>
                <tr>
                  <th>PEMINJAM / TEKNISI &amp; CATATAN</th>
                  <th>TGL MULAI</th>
                  <th>ESTIMASI / SELESAI</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="riwayat in riwayatAsetIni" :key="riwayat.id">
                  <td class="riwayat-note-cell">
                    <div class="font-semibold" style="color:#0f172a;">{{ riwayat.namaPeminjam }}</div>
                    <div style="font-size:0.74rem; color:#94a3b8;">{{ riwayat.divisi }}</div>
                    <div
                      v-if="riwayat.keperluan || (riwayat.status === 'Dikembalikan' && ambilCatatanKembali(riwayat))"
                      :class="[
                        'riwayat-note-group',
                        riwayat.keperluan && riwayat.status === 'Dikembalikan' && ambilCatatanKembali(riwayat)
                          ? 'riwayat-note-group--2col'
                          : ''
                      ]"
                    >
                      <div
                        v-if="riwayat.keperluan"
                        :class="[
                          'riwayat-note',
                          isMaintenanceRingan(riwayat)
                            ? 'riwayat-note--warning'
                            : isLogMaintenance(riwayat)
                              ? 'riwayat-note--danger'
                              : 'riwayat-note--pinjam'
                        ]"
                      >
                        <strong>{{ isMaintenanceRingan(riwayat) ? 'Perbaikan Ringan:' : isLogMaintenance(riwayat) ? 'Maintenance:' : 'Keperluan:' }}</strong>
                        {{ riwayat.keperluan }}
                      </div>
                      <div
                        v-if="riwayat.status === 'Dikembalikan' && ambilCatatanKembali(riwayat)"
                        :class="[
                          'riwayat-note',
                          tipeCatatanKembali(riwayat) === 'danger'
                            ? 'riwayat-note--danger'
                            : tipeCatatanKembali(riwayat) === 'warning'
                              ? 'riwayat-note--warning'
                              : 'riwayat-note--kembali'
                        ]"
                      >
                        <strong>{{ isLogMaintenance(riwayat) ? 'Hasil Perbaikan:' : 'Catatan Kembali:' }}</strong>
                        {{ ambilCatatanKembali(riwayat) }}
                        <span
                          v-if="tipeCatatanKembali(riwayat) === 'warning'"
                          class="perlu-perbaikan-tag"
                        >
                          • perlu perbaikan
                        </span>
                      </div>
                    </div>
                  </td>
                  <td class="text-nowrap" style="color:#64748b;">
                    {{ formatTanggal(riwayat.tglPinjam) }}
                  </td>
                  <td class="text-nowrap" style="color:#64748b;">
                    <template v-if="riwayat.tglKembali">
                      <div style="color:#15803d; font-weight:600;">
                        {{ formatTanggal(riwayat.tglKembali) }}
                      </div>
                      <div
                        v-if="punyaEstimasiKembali(riwayat)"
                        style="font-size:0.72rem; color:#64748b; margin-top:2px;"
                      >
                        Est: {{ formatTanggal(riwayat.estimasiKembali) }}
                      </div>
                    </template>
                    <template v-else-if="punyaEstimasiKembali(riwayat)">
                      <span
                        :class="[
                          'estimasi-table-badge',
                          isRiwayatTerlambat(riwayat) ? 'estimasi-table-badge--late' : ''
                        ]"
                      >
                        Est: {{ formatTanggal(riwayat.estimasiKembali) }}
                      </span>
                    </template>
                    <span v-else>-</span>
                  </td>
                  <td class="text-nowrap">
                    <span
                      :class="[
                        'status-pill',
                        riwayat.status === 'Maintenance'
                          ? isMaintenanceRingan(riwayat)
                            ? 'status-pill--yellow'
                            : 'status-pill--red'
                          : warnaStatus(riwayat.status)
                      ]"
                    >
                      • {{ labelRiwayatStatus(riwayat) }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </DsCard>
      </div>
    </template>

    <!-- MODAL 1: Catat Peminjaman Aset -->
    <DsModal
      v-model="modalPinjamTerbuka"
      title="Catat Peminjaman Aset"
      subtitle="Pilih karyawan terdaftar dan tanggal peminjaman (maksimal 2 aset aktif)"
    >
      <form class="form-stack" @submit.prevent="simpanPeminjaman">
        <div v-if="errorModal" class="alert-error">{{ errorModal }}</div>

        <DsInput
          :modelValue="aset ? `${aset.id} - ${aset.nama}` : ''"
          label="Aset yang Dipinjam"
          placeholder=""
          readonly
        />

        <div class="form-row-2 peminjam-row">
          <!-- Nama Peminjam menggunakan DsCombobox (Strict Autocomplete + Badge Kuota) -->
          <DsCombobox
            v-model="formPinjam.namaPeminjam"
            label="Nama Peminjam"
            placeholder="Ketik nama / kode karyawan . . ."
            aria-label="Tampilkan daftar karyawan"
            :items="karyawanSaranTersaring"
            item-key="kode"
            :item-active="(k) => formPinjam.kodeKaryawan === k.kode"
            :empty-danger="true"
            @select="pilihKaryawan"
          >
            <template #item="{ item: k, active }">
              <div class="combo-item-main">
                <span class="combo-item-title">{{ k.nama }} ({{ k.kode }})</span>
                <span class="combo-item-sub">{{ k.divisi }}</span>
              </div>
              <div class="combo-item-right">
                <span
                  :class="[
                    'quota-mini-pill',
                    infoKuotaKaryawan(k).penuh
                      ? 'quota-mini-pill--full'
                      : infoKuotaKaryawan(k).jumlahAktif > 0
                        ? 'quota-mini-pill--warn'
                        : 'quota-mini-pill--ok'
                  ]"
                >
                  {{
                    infoKuotaKaryawan(k).penuh
                      ? `Penuh ${infoKuotaKaryawan(k).jumlahAktif}/${infoKuotaKaryawan(k).batas}`
                      : `${infoKuotaKaryawan(k).jumlahAktif}/${infoKuotaKaryawan(k).batas} aktif`
                  }}
                </span>
                <span v-if="active" class="combo-check">✓</span>
              </div>
            </template>
            <template #empty>
              <span v-if="formPinjam.divisi.trim() && !karyawanTerpilih">
                Tidak ada karyawan di divisi <strong>"{{ formPinjam.divisi.trim() }}"</strong>
                <span v-if="formPinjam.namaPeminjam.trim()">
                  yang cocok dengan <strong>"{{ formPinjam.namaPeminjam.trim() }}"</strong>
                </span>.
              </span>
              <span v-else>
                Karyawan <strong>"{{ formPinjam.namaPeminjam.trim() }}"</strong> tidak terdaftar di data karyawan.
              </span>
            </template>
          </DsCombobox>

          <!-- Divisi / Departemen menggunakan DsCombobox (Filter Dua Arah dengan Nama Peminjam) -->
          <DsCombobox
            v-model="formPinjam.divisi"
            label="Divisi / Departemen"
            placeholder="Pilih / ketik divisi . . ."
            aria-label="Tampilkan daftar divisi"
            :items="divisiSaranTersaring"
            :empty-danger="true"
            @input="onInputDivisi"
            @select="pilihDivisi"
          >
            <template #empty>
              Divisi <strong>"{{ formPinjam.divisi.trim() }}"</strong> tidak ditemukan.
            </template>
          </DsCombobox>
        </div>

        <!-- Peringatan Jika Nama Diketik Belum Terpilih dari Daftar Karyawan -->
        <div
          v-if="formPinjam.namaPeminjam.trim() && !karyawanTerpilih"
          class="quota-banner quota-banner--danger"
        >
          <div class="quota-banner-warn">
            Pilih karyawan dari daftar saran agar kuota peminjaman dan riwayat profil tercatat akurat.
          </div>
        </div>

        <!-- Indikator Kuota Peminjaman Karyawan Terpilih -->
        <div
          v-else-if="kuotaPeminjamTerpilih"
          :class="[
            'quota-banner',
            kuotaPeminjamTerpilih.penuh ? 'quota-banner--danger' : 'quota-banner--info'
          ]"
        >
          <div class="quota-banner-head">
            <span>
              Kuota Peminjaman Aktif ({{ karyawanTerpilih.nama }}):
              <strong>{{ kuotaPeminjamTerpilih.jumlahAktif }} / {{ kuotaPeminjamTerpilih.batas }} aset</strong>
            </span>
            <span class="quota-banner-badge">
              {{
                kuotaPeminjamTerpilih.penuh
                  ? 'Batas Maksimal Tercapai'
                  : `Sisa kuota: ${kuotaPeminjamTerpilih.sisa}`
              }}
            </span>
          </div>
          <div v-if="kuotaPeminjamTerpilih.daftarAktif.length > 0" class="quota-banner-list">
            Sedang dipinjam:
            <strong>
              {{
                kuotaPeminjamTerpilih.daftarAktif
                  .map((item) => `${item.namaAset} (${item.kodeAset})`)
                  .join(', ')
              }}
            </strong>
          </div>
          <div v-if="kuotaPeminjamTerpilih.penuh" class="quota-banner-warn">
            Karyawan ini harus mengembalikan minimal 1 aset terlebih dahulu sebelum meminjam aset baru.
          </div>
        </div>

        <div class="form-row-2 tanggal-pinjam-row">
          <DsInput
            v-model="formPinjam.tglPinjam"
            label="Tanggal Pinjam"
            type="date"
            disabled
          />
          <DsInput
            v-model="formPinjam.estimasiKembali"
            label="Estimasi Kembali"
            type="date"
            :min="formPinjam.tglPinjam || undefined"
          />
        </div>

        <div class="form-field">
          <label class="form-label">Keperluan Pinjam</label>
          <textarea
            v-model="formPinjam.keperluan"
            rows="3"
            class="form-textarea"
            placeholder="Tuliskan keperluan peminjaman aset . . ."
          ></textarea>
        </div>

        <div class="form-actions">
          <DsButton type="button" variant="secondary" size="medium" @click="modalPinjamTerbuka = false">
            Batal
          </DsButton>
          <DsButton
            type="submit"
            variant="primary"
            size="medium"
            :disabled="
              !karyawanTerpilih ||
              Boolean(kuotaPeminjamTerpilih && kuotaPeminjamTerpilih.penuh)
            "
          >
            Simpan Peminjaman
          </DsButton>
        </div>
      </form>
    </DsModal>

    <!-- MODAL 2: Konfirmasi Pengembalian Aset -->
    <DsModal
      v-model="modalKembaliTerbuka"
      title="Konfirmasi Pengembalian Aset"
      subtitle="Pastikan kondisi fisik dan kelengkapan aset sebelum menandai dikembalikan"
    >
      <form v-if="transaksiAktif" class="form-stack" @submit.prevent="simpanPengembalian">
        <div class="ringkasan-pinjam-box">
          <div><strong>Aset:</strong> {{ aset.nama }} ({{ aset.id }})</div>
          <div><strong>Peminjam:</strong> {{ transaksiAktif.namaPeminjam }} ({{ transaksiAktif.divisi }})</div>
          <div><strong>Tanggal Pinjam:</strong> {{ formatTanggal(transaksiAktif.tglPinjam) }}</div>
          <div v-if="punyaEstimasiKembali(transaksiAktif)">
            <strong>Estimasi Kembali:</strong>
            <span :style="transaksiAktifTerlambat ? 'color:#b91c1c; font-weight:700;' : ''">
              {{ formatTanggal(transaksiAktif.estimasiKembali) }}
              {{ transaksiAktifTerlambat ? '(Melewati Estimasi)' : '' }}
            </span>
          </div>
          <div v-if="transaksiAktif.keperluan">
            <strong>Keperluan Pinjam:</strong> {{ transaksiAktif.keperluan }}
          </div>
        </div>

        <DsSelect
          v-model="formKembali.kondisi"
          label="Kondisi Fisik Saat Dikembalikan"
          :options="opsiKondisi"
        />

        <div class="form-field">
          <label class="form-label">Catatan Pengembalian</label>
          <textarea
            v-model="formKembali.catatan"
            rows="3"
            class="form-textarea"
            placeholder="Contoh: Dikembalikan lengkap beserta charger dan tas..."
          ></textarea>
        </div>

        <div class="form-actions">
          <DsButton type="button" variant="secondary" size="medium" @click="modalKembaliTerbuka = false">
            Batal
          </DsButton>
          <DsButton type="submit" variant="success" size="medium">
            Tandai Dikembalikan
          </DsButton>
        </div>
      </form>
    </DsModal>

    <!-- MODAL 3: Form Perbaikan Teknisi (Khusus Admin Aset & Superadmin) -->
    <DsModal
      v-model="modalMulaiPerbaikanTerbuka"
      title="Form Perbaikan Aset"
      subtitle="Catat tanggal perbaikan, estimasi selesai, dan tindakan teknisi (aset terkunci selama diperbaiki)"
    >
      <form v-if="aset" class="form-stack" @submit.prevent="simpanMulaiPerbaikan">
        <div v-if="errorPerbaikan" class="alert-error">{{ errorPerbaikan }}</div>

        <div class="ringkasan-pinjam-box">
          <div><strong>Aset:</strong> {{ aset.nama }} ({{ aset.id }})</div>
          <div><strong>Kategori &amp; Lokasi:</strong> {{ aset.kategori }} &bull; {{ aset.lokasi }}</div>
          <div><strong>Kondisi Saat Ini:</strong> {{ aset.kondisi || 'Baik' }}</div>
        </div>

        <div class="form-row-2 tanggal-pinjam-row">
          <DsInput
            v-model="formPerbaikan.tglMulai"
            label="Tanggal Mulai Perbaikan"
            type="date"
            disabled
          />
          <DsInput
            v-model="formPerbaikan.estimasiSelesai"
            label="Estimasi Selesai Perbaikan"
            type="date"
            :min="formPerbaikan.tglMulai || undefined"
          />
        </div>

        <div class="form-field">
          <label class="form-label">Keterangan / Tindakan Perbaikan</label>
          <textarea
            v-model="formPerbaikan.catatan"
            rows="3"
            class="form-textarea"
            placeholder="Contoh: Pengecekan komponen rusak, penggantian layar/sparepart..."
          ></textarea>
        </div>

        <div class="form-actions">
          <DsButton type="button" variant="secondary" size="medium" @click="modalMulaiPerbaikanTerbuka = false">
            Batal
          </DsButton>
          <DsButton type="submit" variant="primary" size="medium">
            Simpan Perbaikan
          </DsButton>
        </div>
      </form>
    </DsModal>

    <!-- MODAL 4: Selesai Perbaikan Aset (Khusus Admin Aset & Superadmin) -->
    <DsModal
      v-model="modalSelesaiPerbaikanTerbuka"
      title="Selesai Perbaikan Aset"
      subtitle="Perbarui kondisi fisik aset agar siap dipinjamkan kembali"
    >
      <form v-if="aset" class="form-stack" @submit.prevent="simpanSelesaiPerbaikan">
        <div class="ringkasan-pinjam-box">
          <div><strong>Aset:</strong> {{ aset.nama }} ({{ aset.id }})</div>
          <div v-if="maintenanceAktif">
            <strong>Mulai Perbaikan:</strong> {{ formatTanggal(maintenanceAktif.tglPinjam) }}
          </div>
          <div v-if="maintenanceAktif && punyaEstimasiKembali(maintenanceAktif)">
            <strong>Estimasi Selesai:</strong> {{ formatTanggal(maintenanceAktif.estimasiKembali) }}
          </div>
          <div v-if="maintenanceAktif && maintenanceAktif.keperluan">
            <strong>Tindakan / Kendala:</strong> {{ maintenanceAktif.keperluan }}
          </div>
        </div>

        <DsSelect
          v-model="formSelesaiPerbaikan.kondisi"
          label="Kondisi Fisik Setelah Perbaikan"
          :options="opsiKondisiSetelahPerbaikan"
        />

        <div class="form-field">
          <label class="form-label">Catatan Hasil Perbaikan</label>
          <textarea
            v-model="formSelesaiPerbaikan.catatan"
            rows="3"
            class="form-textarea"
            placeholder="Contoh: Komponen sudah diganti baru dan dites berfungsi normal..."
          ></textarea>
        </div>

        <div class="form-actions">
          <DsButton type="button" variant="secondary" size="medium" @click="modalSelesaiPerbaikanTerbuka = false">
            Batal
          </DsButton>
          <DsButton type="submit" variant="success" size="medium">
            Tandai Selesai Perbaikan
          </DsButton>
        </div>
      </form>
    </DsModal>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAsetStore } from '../stores/asetStore'
import { usePeminjamanStore, ambilTanggalHariIniLokal } from '../stores/peminjamanStore'
import { useKaryawan } from '../composables/useKaryawan'
import { useFormat } from '../composables/useFormat'
import { useAuth } from '../composables/useAuth'
import DsCard from '../components/Ds/DsCard.vue'
import DsButton from '../components/Ds/DsButton.vue'
import DsModal from '../components/Ds/DsModal.vue'
import DsInput from '../components/Ds/DsInput.vue'
import DsSelect from '../components/Ds/DsSelect.vue'
import DsCombobox from '../components/Ds/DsCombobox.vue'

// 1. Inisialisasi route, router, Pinia store, & composables
const route = useRoute()
const router = useRouter()
const asetStore = useAsetStore()
const peminjamanStore = usePeminjamanStore()
const { daftarKaryawan, muatKaryawan } = useKaryawan()
const { formatTanggal, warnaStatus, labelStatus } = useFormat()
const { bisaKelolaAset, bisaKelolaPeminjaman } = useAuth()

// 2. Kembali ke Daftar Aset atau Riwayat Peminjaman sambil menjaga posisi halaman & filter terakhir
const teksTombolKembali = computed(() =>
  route.query.from === 'riwayat' ? 'Kembali ke Riwayat Peminjaman' : 'Kembali ke Daftar Aset'
)

// Mengarahkan kembali ke halaman asal beserta posisi halaman & filter pencarian terakhir
function kembaliKeHalamanAsal() {
  const query = {}
  if (typeof route.query.page === 'string' && route.query.page) {
    query.page = route.query.page
  }
  if (typeof route.query.q === 'string' && route.query.q) {
    query.q = route.query.q
  }
  if (typeof route.query.status === 'string' && route.query.status) {
    query.status = route.query.status
  }

  if (route.query.from === 'riwayat') {
    router.push({
      path: '/riwayat',
      query
    })
    return
  }

  router.push({
    path: '/aset',
    query
  })
}

// 3. State notifikasi, modal, dan kalender mini
const pesanSukses = ref('')
const errorModal = ref('')
const errorPerbaikan = ref('')
const modalPinjamTerbuka = ref(false)
const modalKembaliTerbuka = ref(false)
const modalMulaiPerbaikanTerbuka = ref(false)
const modalSelesaiPerbaikanTerbuka = ref(false)
const kalenderTerbuka = ref(false)
const kalenderPerbaikanTerbuka = ref(false)

const patokanBulan = ref(new Date(new Date().getFullYear(), new Date().getMonth(), 1))
const patokanBulanPerbaikan = ref(new Date(new Date().getFullYear(), new Date().getMonth(), 1))

const namaBulan = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
]

// Menyusun grid tanggal untuk 1 bulan pada kalender mini di dalam modal
function bangunHariKalender(patokanDate, batasMin) {
  const thn = patokanDate.getFullYear()
  const bln = patokanDate.getMonth()
  const hariPertama = new Date(thn, bln, 1).getDay()
  const jumlahHari = new Date(thn, bln + 1, 0).getDate()
  const hasil = []

  for (let i = 0; i < hariPertama; i++) {
    hasil.push({ hari: '', iso: '', terlarang: true })
  }

  for (let d = 1; d <= jumlahHari; d++) {
    const mm = String(bln + 1).padStart(2, '0')
    const dd = String(d).padStart(2, '0')
    const iso = `${thn}-${mm}-${dd}`
    hasil.push({
      hari: d,
      iso,
      terlarang: Boolean(batasMin && iso < batasMin)
    })
  }

  return hasil
}

const labelBulanKalender = computed(() => {
  const thn = patokanBulan.value.getFullYear()
  const bln = patokanBulan.value.getMonth()
  return `${namaBulan[bln]} ${thn}`
})

const daftarHariKalender = computed(() =>
  bangunHariKalender(patokanBulan.value, formPinjam.tglPinjam || '')
)

// Membuka atau menutup kalender mini estimasi kembali peminjaman
function toggleKalenderEstimasi() {
  const sumber = formPinjam.estimasiKembali || formPinjam.tglPinjam
  if (sumber) {
    const [y, m] = sumber.split('-').map(Number)
    if (y && m) {
      patokanBulan.value = new Date(y, m - 1, 1)
    }
  }
  kalenderTerbuka.value = !kalenderTerbuka.value
}

// Menggeser bulan yang tampil pada kalender mini peminjaman
function geserBulan(delta) {
  patokanBulan.value = new Date(
    patokanBulan.value.getFullYear(),
    patokanBulan.value.getMonth() + delta,
    1
  )
}

// Mengisi tanggal estimasi kembali saat salah satu angka tanggal diklik
function pilihTanggalKalender(sel) {
  if (!sel?.iso || sel.terlarang) return
  formPinjam.estimasiKembali = sel.iso
  kalenderTerbuka.value = false
}

const labelBulanKalenderPerbaikan = computed(() => {
  const thn = patokanBulanPerbaikan.value.getFullYear()
  const bln = patokanBulanPerbaikan.value.getMonth()
  return `${namaBulan[bln]} ${thn}`
})

const daftarHariKalenderPerbaikan = computed(() =>
  bangunHariKalender(patokanBulanPerbaikan.value, formPerbaikan.tglMulai || '')
)

// Membuka atau menutup kalender mini estimasi selesai perbaikan
function toggleKalenderPerbaikan() {
  const sumber = formPerbaikan.estimasiSelesai || formPerbaikan.tglMulai
  if (sumber) {
    const [y, m] = sumber.split('-').map(Number)
    if (y && m) {
      patokanBulanPerbaikan.value = new Date(y, m - 1, 1)
    }
  }
  kalenderPerbaikanTerbuka.value = !kalenderPerbaikanTerbuka.value
}

// Menggeser bulan yang tampil pada kalender mini perbaikan
function geserBulanPerbaikan(delta) {
  patokanBulanPerbaikan.value = new Date(
    patokanBulanPerbaikan.value.getFullYear(),
    patokanBulanPerbaikan.value.getMonth() + delta,
    1
  )
}

// Mengisi tanggal estimasi selesai perbaikan saat salah satu tanggal diklik
function pilihTanggalKalenderPerbaikan(sel) {
  if (!sel?.iso || sel.terlarang) return
  formPerbaikan.estimasiSelesai = sel.iso
  kalenderPerbaikanTerbuka.value = false
}

// 4. Helper membaca catatan & deteksi kondisi pengembalian / estimasi terlambat
function ambilCatatanKembali(item) {
  if (!item) return ''
  return (item.catatanPengembalian || item.catatanKembali || item.catatan || '').trim()
}

// Mengecek apakah sebuah baris riwayat merupakan log perbaikan/maintenance
function isLogMaintenance(item) {
  return Boolean(item?.isMaintenance || item?.status === 'Maintenance' || item?.kodePeminjam === 'MAINTENANCE')
}

// Mengecek apakah log perbaikan berasal dari kondisi Rusak Ringan
function isMaintenanceRingan(item) {
  return isLogMaintenance(item) && String(item?.kondisiAwal || '').toLowerCase() === 'rusak ringan'
}

// Mengecek apakah transaksi punya tanggal estimasi kembali yang valid
function punyaEstimasiKembali(item) {
  const est = String(item?.estimasiKembali || '').trim()
  return Boolean(est && est !== '-')
}

// Mengecek apakah peminjaman atau maintenance aktif sudah melewati tanggal estimasi
function isRiwayatTerlambat(item) {
  if (!['Dipinjamkan', 'Maintenance'].includes(item?.status) || !punyaEstimasiKembali(item)) return false
  return String(item.estimasiKembali).trim() < ambilTanggalHariIniLokal()
}

// Menentukan warna kotak catatan kembali berdasarkan kondisi fisik / isi catatan
function tipeCatatanKembali(item) {
  const kondisi = String(item?.kondisiKembali || '').toLowerCase()
  const catatan = ambilCatatanKembali(item).toLowerCase()

  if (kondisi === 'rusak berat' || /rusak berat|patah|pecah|hancur|total/i.test(catatan)) {
    return 'danger'
  }
  if (kondisi === 'rusak ringan' || /rusak ringan|retak|lecet|perlu perbaikan/i.test(catatan)) {
    return 'warning'
  }
  return 'kembali'
}

// Menentukan teks badge status di tabel riwayat aset
function labelRiwayatStatus(item) {
  if (item.status === 'Dikembalikan') {
    return isLogMaintenance(item) ? 'Selesai Perbaikan' : 'Selesai'
  }
  if (item.status === 'Maintenance') return 'Maintenance'
  return 'Dipinjam'
}

// 5. Muat data aset, transaksi peminjaman, dan karyawan saat halaman dibuka
onMounted(() => {
  asetStore.muatAset()
  peminjamanStore.muatPeminjaman()
  muatKaryawan()
})

// 6. Ambil data aset aktif, riwayat aset ini, transaksi aktif, & maintenance aktif
const aset = computed(() => asetStore.ambilAsetById(route.params.id))
const riwayatAsetIni = computed(() =>
  aset.value ? peminjamanStore.riwayatPerAset(aset.value.id) : []
)
const transaksiAktif = computed(() =>
  aset.value ? peminjamanStore.peminjamanAktifByAset(aset.value.id) : null
)
const maintenanceAktif = computed(() =>
  aset.value ? peminjamanStore.maintenanceAktifByAset(aset.value.id) : null
)
const transaksiAktifTerlambat = computed(() =>
  Boolean(transaksiAktif.value && isRiwayatTerlambat(transaksiAktif.value))
)

// 7. Opsi kondisi fisik saat pengembalian & setelah perbaikan
const opsiKondisi = [
  { value: 'Sangat Baik', label: 'Sangat Baik' },
  { value: 'Baik', label: 'Baik' },
  { value: 'Rusak Ringan', label: 'Rusak Ringan' },
  { value: 'Rusak Berat', label: 'Rusak Berat' }
]

const opsiKondisiSetelahPerbaikan = [
  { value: 'Sangat Baik', label: 'Sangat Baik' },
  { value: 'Baik', label: 'Baik' },
  { value: 'Rusak Ringan', label: 'Rusak Ringan (Masih Perlu Pantauan)' }
]

// 8. State Form Modal Peminjaman, Pengembalian, & Perbaikan
const formPinjam = reactive({
  namaPeminjam: '',
  kodeKaryawan: '',
  divisi: '',
  tglPinjam: '',
  estimasiKembali: '',
  keperluan: ''
})

const formKembali = reactive({
  kondisi: 'Baik',
  catatan: ''
})

const formPerbaikan = reactive({
  tglMulai: '',
  estimasiSelesai: '',
  catatan: ''
})

const formSelesaiPerbaikan = reactive({
  kondisi: 'Baik',
  catatan: ''
})

// Menghitung kuota peminjaman aktif milik satu karyawan
function infoKuotaKaryawan(karyawanItem) {
  return peminjamanStore.cekKuotaKaryawan(karyawanItem.kode, karyawanItem.nama)
}

// Daftar divisi unik yang diambil otomatis dari master data karyawan
const daftarDivisiUnik = computed(() => {
  const semuaDivisi = daftarKaryawan.value
    .map((k) => String(k.divisi || '').trim())
    .filter(Boolean)
  return [...new Set(semuaDivisi)]
})

// Menyaring pilihan divisi sesuai teks yang diketik di kolom Divisi / Departemen
const divisiSaranTersaring = computed(() => {
  const kata = String(formPinjam.divisi || '').trim().toLowerCase()
  if (!kata) return daftarDivisiUnik.value
  const persisSama = daftarDivisiUnik.value.some((div) => div.toLowerCase() === kata)
  if (persisSama) return daftarDivisiUnik.value
  return daftarDivisiUnik.value.filter((div) => div.toLowerCase().includes(kata))
})

// Mencocokkan karyawan secara ketat dari teks input nama / kode karyawan
function cariKaryawanDariInput(teksInput) {
  const bersih = teksInput.trim().replace(/\s+/g, ' ').toLowerCase()
  if (!bersih) return null
  return (
    daftarKaryawan.value.find(
      (k) =>
        `${k.nama} (${k.kode})`.toLowerCase() === bersih ||
        k.nama.trim().toLowerCase() === bersih ||
        k.kode.trim().toLowerCase() === bersih
    ) || null
  )
}

const karyawanTerpilih = computed(() => {
  if (formPinjam.kodeKaryawan) {
    const byKode = daftarKaryawan.value.find(
      (k) => k.kode.toLowerCase() === formPinjam.kodeKaryawan.toLowerCase()
    )
    if (byKode) return byKode
  }
  return cariKaryawanDariInput(formPinjam.namaPeminjam)
})

const kuotaPeminjamTerpilih = computed(() => {
  if (!karyawanTerpilih.value) return null
  return peminjamanStore.cekKuotaKaryawan(
    karyawanTerpilih.value.kode,
    karyawanTerpilih.value.nama
  )
})

// Menyaring daftar karyawan berdasarkan kolom Divisi yang diketik dan teks Nama Peminjam
const karyawanSaranTersaring = computed(() => {
  const kataNama = String(formPinjam.namaPeminjam || '').trim().toLowerCase()
  const kataDivisi = String(formPinjam.divisi || '').trim().toLowerCase()

  const persisSamaKaryawan = daftarKaryawan.value.some(
    (k) => `${k.nama} (${k.kode})`.toLowerCase() === kataNama || k.nama.toLowerCase() === kataNama
  )

  if (persisSamaKaryawan) return daftarKaryawan.value

  let hasil = daftarKaryawan.value
  if (kataDivisi) {
    hasil = hasil.filter((k) => String(k.divisi || '').toLowerCase().includes(kataDivisi))
  }

  if (kataNama) {
    hasil = hasil.filter(
      (k) =>
        `${k.nama} (${k.kode})`.toLowerCase().includes(kataNama) ||
        k.nama.toLowerCase().includes(kataNama) ||
        k.kode.toLowerCase().includes(kataNama) ||
        String(k.divisi || '').toLowerCase().includes(kataNama)
    )
  }

  return hasil
})

// Mengisi nama, kode, dan divisi karyawan secara otomatis saat dipilih dari DsCombobox
function pilihKaryawan(karyawanItem) {
  formPinjam.namaPeminjam = `${karyawanItem.nama} (${karyawanItem.kode})`
  formPinjam.kodeKaryawan = karyawanItem.kode
  formPinjam.divisi = karyawanItem.divisi
}

// Saat user mengetik di kolom divisi, reset karyawan terpilih jika divisinya sudah tidak cocok
function onInputDivisi() {
  const kataDivisi = String(formPinjam.divisi || '').trim().toLowerCase()
  if (karyawanTerpilih.value) {
    const divisiKaryawan = String(karyawanTerpilih.value.divisi || '').toLowerCase()
    if (!kataDivisi || !divisiKaryawan.includes(kataDivisi)) {
      formPinjam.namaPeminjam = ''
      formPinjam.kodeKaryawan = ''
    }
  }
}

// Mengisi kolom divisi dari pilihan DsCombobox dan mereset peminjam jika beda divisi
function pilihDivisi(divisiDipilih) {
  formPinjam.divisi = divisiDipilih
  if (karyawanTerpilih.value) {
    const divisiKaryawan = String(karyawanTerpilih.value.divisi || '').toLowerCase()
    if (divisiKaryawan !== String(divisiDipilih).toLowerCase()) {
      formPinjam.namaPeminjam = ''
      formPinjam.kodeKaryawan = ''
    }
  }
}

// Saat nama peminjam berubah: isi otomatis divisi jika cocok, tapi pertahankan filter divisi manual
watch(
  () => formPinjam.namaPeminjam,
  (nilaiBaru) => {
    const cocok = cariKaryawanDariInput(nilaiBaru)
    if (cocok) {
      formPinjam.kodeKaryawan = cocok.kode
      formPinjam.divisi = cocok.divisi
    } else if (formPinjam.kodeKaryawan) {
      formPinjam.kodeKaryawan = ''
      formPinjam.divisi = ''
    }
  }
)

// 9. Buka Modal Peminjaman dengan tanggal lokal WIB
function bukaModalPinjam() {
  if (!aset.value || aset.value.status !== 'Tersedia') return
  errorModal.value = ''
  pesanSukses.value = ''
  kalenderTerbuka.value = false
  Object.assign(formPinjam, {
    namaPeminjam: '',
    kodeKaryawan: '',
    divisi: '',
    tglPinjam: ambilTanggalHariIniLokal(),
    estimasiKembali: '',
    keperluan: ''
  })
  modalPinjamTerbuka.value = true
}

// 10. Simpan Peminjaman Baru ke Pinia Store
function simpanPeminjaman() {
  errorModal.value = ''
  if (!karyawanTerpilih.value) {
    errorModal.value = 'Peminjam wajib dipilih dari daftar karyawan yang terdaftar.'
    return
  }
  if (!formPinjam.tglPinjam) {
    errorModal.value = 'Tanggal pinjam wajib diisi.'
    return
  }
  if (formPinjam.estimasiKembali && formPinjam.estimasiKembali < formPinjam.tglPinjam) {
    errorModal.value = 'Tanggal estimasi kembali tidak boleh lebih awal dari tanggal pinjam.'
    return
  }

  const hasil = peminjamanStore.catatPeminjaman({
    kodeAset: aset.value.id,
    kodePeminjam: karyawanTerpilih.value.kode,
    namaPeminjam: karyawanTerpilih.value.nama,
    divisi: karyawanTerpilih.value.divisi,
    tglPinjam: formPinjam.tglPinjam,
    estimasiKembali: formPinjam.estimasiKembali,
    keperluan: formPinjam.keperluan.trim()
  })

  if (!hasil.sukses) {
    errorModal.value = hasil.pesan
    return
  }

  kalenderTerbuka.value = false
  modalPinjamTerbuka.value = false
  pesanSukses.value = `Berhasil mencatat peminjaman ${aset.value.nama} kepada ${karyawanTerpilih.value.nama}.`
}

// 11. Buka Modal Konfirmasi Pengembalian
function bukaModalKembali() {
  if (!transaksiAktif.value) return
  pesanSukses.value = ''
  formKembali.kondisi = aset.value.kondisi || 'Baik'
  formKembali.catatan = ''
  modalKembaliTerbuka.value = true
}

// Memproses pengembalian aset beserta kondisi fisik dan catatannya
function simpanPengembalian() {
  if (!transaksiAktif.value) return
  const catatanBersih = formKembali.catatan.trim()
  const hasil = peminjamanStore.kembalikanAset(
    transaksiAktif.value.id,
    catatanBersih,
    formKembali.kondisi
  )
  if (hasil.sukses) {
    modalKembaliTerbuka.value = false
    pesanSukses.value =
      hasil.statusAset === 'Perbaikan'
        ? `Aset ${aset.value.nama} (${aset.value.id}) dikembalikan dengan kondisi Rusak Berat dan otomatis masuk status Maintenance.`
        : `Aset ${aset.value.nama} (${aset.value.id}) telah ditandai Dikembalikan dan kini berstatus Tersedia.`
  }
}

// 12. Buka Modal Perbaikan Teknisi (Khusus Admin Aset & Superadmin)
function bukaModalMulaiPerbaikan() {
  if (!aset.value || aset.value.status === 'Dipinjam') return
  errorPerbaikan.value = ''
  pesanSukses.value = ''
  kalenderPerbaikanTerbuka.value = false
  const logAktif = maintenanceAktif.value
  Object.assign(formPerbaikan, {
    tglMulai: (logAktif && logAktif.tglPinjam) || ambilTanggalHariIniLokal(),
    estimasiSelesai:
      logAktif && logAktif.estimasiKembali && logAktif.estimasiKembali !== '-'
        ? logAktif.estimasiKembali
        : '',
    catatan: (logAktif && logAktif.keperluan) || ''
  })
  modalMulaiPerbaikanTerbuka.value = true
}

// Menyimpan catatan mulai perbaikan & estimasi selesai teknisi
function simpanMulaiPerbaikan() {
  errorPerbaikan.value = ''
  if (!formPerbaikan.tglMulai) {
    errorPerbaikan.value = 'Tanggal mulai perbaikan wajib diisi.'
    return
  }
  if (formPerbaikan.estimasiSelesai && formPerbaikan.estimasiSelesai < formPerbaikan.tglMulai) {
    errorPerbaikan.value = 'Estimasi selesai tidak boleh lebih awal dari tanggal mulai perbaikan.'
    return
  }

  const hasil = peminjamanStore.mulaiPerbaikanAset({
    kodeAset: aset.value.id,
    tglMulai: formPerbaikan.tglMulai,
    estimasiSelesai: formPerbaikan.estimasiSelesai,
    catatan: formPerbaikan.catatan
  })

  if (!hasil.sukses) {
    errorPerbaikan.value = hasil.pesan
    return
  }

  kalenderPerbaikanTerbuka.value = false
  modalMulaiPerbaikanTerbuka.value = false
  pesanSukses.value = `Data perbaikan ${aset.value.nama} (${aset.value.id}) berhasil disimpan. Aset terkunci selama proses perbaikan.`
}

// 13. Buka Modal Selesai Perbaikan Aset (Khusus Admin Aset & Superadmin)
function bukaModalSelesaiPerbaikan() {
  if (!aset.value || aset.value.status !== 'Perbaikan') return
  pesanSukses.value = ''
  formSelesaiPerbaikan.kondisi = 'Baik'
  formSelesaiPerbaikan.catatan = ''
  modalSelesaiPerbaikanTerbuka.value = true
}

// Menandai perbaikan selesai dan mengembalikan status aset menjadi Tersedia
function simpanSelesaiPerbaikan() {
  if (!aset.value) return
  const hasil = peminjamanStore.selesaiPerbaikanAset(
    aset.value.id,
    formSelesaiPerbaikan.catatan,
    formSelesaiPerbaikan.kondisi
  )
  if (hasil.sukses) {
    modalSelesaiPerbaikanTerbuka.value = false
    pesanSukses.value = `Perbaikan ${aset.value.nama} (${aset.value.id}) selesai. Aset kini berstatus Tersedia (${hasil.kondisiTerbaru}).`
  }
}
</script>

<style scoped>
.back-link {
  background: none;
  border: none;
  color: #64748b;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  padding: 0;
}

.back-link:hover {
  color: #0f172a;
}

.detail-header-card {
  padding: 20px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.detail-header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.detail-thumb {
  width: 56px;
  height: 56px;
  border-radius: 10px;
  background-color: #eff6ff;
  flex-shrink: 0;
}

.detail-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.detail-aset-name {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 700;
  color: #0f172a;
}

.detail-aset-meta {
  margin: 4px 0 0 0;
  font-size: 0.85rem;
  color: #64748b;
}

.detail-header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.overdue-detail-banner {
  padding: 12px 16px;
  border-radius: 8px;
  background-color: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
  font-size: 0.84rem;
  line-height: 1.45;
}

.estimasi-table-badge {
  display: inline-block;
  font-size: 0.74rem;
  font-weight: 600;
  color: #b45309;
  background-color: #fffbeb;
  border: 1px solid #fde68a;
  padding: 2px 7px;
  border-radius: 6px;
}

.estimasi-table-badge--late {
  color: #b91c1c;
  background-color: #fef2f2;
  border-color: #fecaca;
}

.detail-bottom-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.45fr);
  gap: 20px;
  align-items: start;
}

.detail-panel {
  padding: 20px 24px;
  min-width: 0;
}

.detail-panel-title {
  margin: 0 0 14px 0;
  font-size: 0.98rem;
  font-weight: 700;
  color: #0f172a;
}

.detail-history-table th,
.detail-history-table td {
  padding: 12px 12px;
  font-size: 0.82rem;
  vertical-align: top;
}

.riwayat-note-cell {
  min-width: 240px;
  width: 100%;
}

.riwayat-note-group {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
  margin-top: 8px;
  width: 100%;
}

.riwayat-note-group--2col {
  grid-template-columns: repeat(2, minmax(150px, 1fr));
  min-width: 320px;
  align-items: stretch;
}

.riwayat-note {
  padding: 6px 9px;
  border-radius: 6px;
  font-size: 0.73rem;
  line-height: 1.38;
  min-width: 0;
  width: 100%;
  box-sizing: border-box;
  overflow-wrap: anywhere;
}

.riwayat-note--pinjam {
  background-color: #f8fafc;
  color: #475569;
  border: 1px solid #e2e8f0;
}

.riwayat-note--kembali {
  background-color: #f0fdf4;
  color: #166534;
  border: 1px solid #bbf7d0;
}

.riwayat-note--warning {
  background-color: #fff7ed;
  color: #c2410c;
  border: 1px solid #fed7aa;
}

.riwayat-note--danger {
  background-color: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
}

.perlu-perbaikan-tag {
  display: inline-block;
  margin-left: 4px;
  font-size: 0.68rem;
  font-weight: 600;
  color: #ea580c;
}

/* Isi Slot Item DsCombobox */
.combo-item-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.combo-item-title {
  font-size: 0.83rem;
  font-weight: 600;
  line-height: 1.25;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.combo-item-sub {
  font-size: 0.72rem;
  line-height: 1.25;
  color: #64748b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.combo-item-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.quota-mini-pill {
  font-size: 0.68rem;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 999px;
  white-space: nowrap;
}

.quota-mini-pill--ok {
  background-color: #f1f5f9;
  color: #475569;
}

.quota-mini-pill--warn {
  background-color: #fef3c7;
  color: #b45309;
}

.quota-mini-pill--full {
  background-color: #fee2e2;
  color: #b91c1c;
}

.combo-check {
  font-size: 0.78rem;
  font-weight: 700;
  color: #2563eb;
  flex-shrink: 0;
}

/* Kotak Info Kuota Peminjaman */
.quota-banner {
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 0.78rem;
  line-height: 1.45;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.quota-banner--info {
  background-color: #eff6ff;
  border: 1px solid #bfdbfe;
  color: #1e3a8a;
}

.quota-banner--danger {
  background-color: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
}

.quota-banner-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.quota-banner-badge {
  font-size: 0.7rem;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background-color: rgba(255, 255, 255, 0.75);
}

.quota-banner-list {
  font-size: 0.74rem;
}

.quota-banner-warn {
  font-size: 0.74rem;
  font-weight: 600;
}

.estimasi-kembali-wrap {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.kalender-mini-btn {
  align-self: flex-start;
  background: #f1f5f9;
  border: 1px solid #cbd5e1;
  color: #334155;
  font-size: 0.72rem;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 6px;
  cursor: pointer;
}

.kalender-mini-btn:hover {
  background: #e2e8f0;
}

.mini-kalender-box {
  border: 1px solid #e2e8f0;
  background-color: #f8fafc;
  border-radius: 10px;
  padding: 10px;
  max-width: 100%;
  box-sizing: border-box;
}

.mini-kalender-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 0.82rem;
  font-weight: 700;
  color: #0f172a;
}

.mini-kalender-nav {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 2px 8px;
  cursor: pointer;
  font-size: 0.85rem;
  color: #334155;
}

.mini-kalender-hari {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  text-align: center;
  font-size: 0.68rem;
  font-weight: 600;
  color: #64748b;
  margin-bottom: 4px;
}

.mini-kalender-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 3px;
}

.mini-kalender-tgl {
  border: 1px solid transparent;
  background: #ffffff;
  color: #0f172a;
  font-size: 0.74rem;
  padding: 5px 0;
  border-radius: 6px;
  text-align: center;
  cursor: pointer;
}

.mini-kalender-tgl:hover:not(:disabled) {
  border-color: #2563eb;
  color: #2563eb;
}

.mini-kalender-tgl--aktif {
  background: #2563eb !important;
  color: #ffffff !important;
  font-weight: 700;
}

.mini-kalender-tgl--disabled {
  color: #cbd5e1;
  background: #f1f5f9;
  cursor: not-allowed;
}

.mini-kalender-tgl--kosong {
  background: transparent;
  pointer-events: none;
}

.spec-list {
  display: flex;
  flex-direction: column;
}

.spec-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid #f1f5f9;
  font-size: 0.86rem;
}

.spec-label {
  color: #64748b;
}

.spec-value {
  font-weight: 600;
  color: #0f172a;
  text-align: right;
}

.catatan-box {
  margin-top: 16px;
  padding: 14px 16px;
  background-color: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}

.catatan-title {
  font-size: 0.8rem;
  font-weight: 700;
  color: #334155;
  margin-bottom: 4px;
}

.catatan-text {
  margin: 0;
  font-size: 0.82rem;
  color: #64748b;
  line-height: 1.5;
}

.ringkasan-pinjam-box {
  padding: 12px 14px;
  margin-bottom: 16px;
  background-color: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 0.84rem;
  color: #334155;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

@media (max-width: 960px) {
  .detail-bottom-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 600px) {
  .detail-header-card {
    padding: 16px;
  }

  .detail-header-actions {
    width: 100%;
  }

  .detail-header-actions :deep(button) {
    flex: 1 1 auto;
  }

  .detail-panel {
    padding: 16px;
  }

  .riwayat-note-cell {
    min-width: 240px;
  }

  .riwayat-note-group--2col {
    grid-template-columns: repeat(2, minmax(135px, 1fr));
    min-width: 280px;
  }

  .peminjam-row,
  .tanggal-pinjam-row {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }

  .combo-item-title {
    font-size: 0.8rem;
  }

  .combo-item-sub {
    font-size: 0.69rem;
  }
}
</style>