# PETORA INDONESIA

**Integrated Petshop, Pet Care & Pet Health Management Platform**

> One Platform. Complete Pet Care Ecosystem.

PETORA INDONESIA adalah platform digital terintegrasi yang dirancang untuk mengelola seluruh ekosistem bisnis hewan peliharaan dalam satu sistem. Platform ini menggabungkan operasional Petshop, layanan Pet Care, Veterinary Management, Digital Pet Health Records, E-Commerce, Point of Sale (POS), Inventory, Finance, Customer Relationship Management, dan Business Intelligence.

PETORA tidak hanya berfungsi sebagai sistem penjualan produk atau pemesanan layanan, tetapi sebagai pusat pengelolaan bisnis sekaligus pusat informasi dan pemantauan kesehatan hewan peliharaan.

Platform menyediakan pengalaman berbeda untuk pelanggan, staf operasional, tenaga medis, administrator, dan pemilik bisnis melalui sistem hak akses yang terintegrasi.

---

## Daftar Isi

1. [Project Overview](#1-project-overview)
2. [Product Ecosystem](#2-product-ecosystem)
3. [User Roles & Access Management](#3-user-roles--access-management)
4. [Customer Portal](#4-customer-portal)
5. [Petshop Commerce Management](#5-petshop-commerce-management)
6. [Pet Care Operations](#6-pet-care-operations)
7. [Staff & Human Resource Management](#7-staff--human-resource-management)
8. [Supplier & Procurement Management](#8-supplier--procurement-management)
9. [Finance Management](#9-finance-management)
10. [Accounting Management](#10-accounting-management)
11. [Customer Relationship Management (CRM)](#11-customer-relationship-management-crm)
12. [Marketing & Loyalty Management](#12-marketing--loyalty-management)
13. [Review & Feedback Management](#13-review--feedback-management)
14. [Notification & Automation Engine](#14-notification--automation-engine)
15. [Business Intelligence & Analytics](#15-business-intelligence--analytics)
16. [Multi-Branch Management](#16-multi-branch-management)
17. [System Administration](#17-system-administration)
18. [Technology Stack](#18-technology-stack)
19. [System Architecture](#19-system-architecture)
20. [Repository Structure](#20-repository-structure)
21. [Database Architecture](#21-database-architecture)
22. [Business Workflow Integration](#22-business-workflow-integration)
23. [Environment Configuration](#23-environment-configuration)
24. [Installation & Development](#24-installation--development)
25. [Security Architecture](#25-security-architecture)
26. [Testing Strategy](#26-testing-strategy)
27. [Production Deployment](#27-production-deployment)
28. [Development Standards](#28-development-standards)
29. [Documentation Structure](#29-documentation-structure)
30. [Product Completion Standards](#30-product-completion-standards)
31. [Product Scope](#31-product-scope)
32. [Contribution Guidelines](#32-contribution-guidelines)
33. [License](#33-license)
34. [Brand Identity](#34-brand-identity)

---

## 1. Project Overview

| Informasi | Detail |
|---|---|
| Nama Platform | PETORA INDONESIA |
| Platform Type | Integrated Pet Business Management System |
| Product Category | Petshop, Pet Care, Veterinary & E-Commerce |
| Architecture | Modular Monolith |
| Frontend | Next.js 16 |
| Language | TypeScript |
| Database | PostgreSQL |
| ORM | Drizzle ORM |
| Authentication | Better Auth |
| Styling | Tailwind CSS |
| UI Components | shadcn/ui |
| Validation | Zod |
| Currency | Indonesian Rupiah (IDR) |
| Default Timezone | Asia/Jakarta |
| Default Language | Bahasa Indonesia |
| Application Type | Full-Stack Web Application |

### Product Vision

Menjadi platform digital terintegrasi yang menghubungkan pemilik hewan, penyedia produk, layanan perawatan, tenaga profesional, dan pengelola bisnis dalam satu ekosistem.

### Product Mission

1. Menyediakan sistem pengelolaan Petshop dan Pet Care yang terintegrasi.
2. Mempermudah pelanggan dalam mengelola kebutuhan hewan peliharaan.
3. Menyediakan rekam kesehatan digital yang terstruktur.
4. Meningkatkan efisiensi operasional bisnis.
5. Menyediakan sistem transaksi, inventaris, dan keuangan yang terpusat.
6. Mendukung pengembangan bisnis dari satu cabang hingga banyak cabang.
7. Membangun pengalaman layanan yang transparan dan berkelanjutan.

---

## 2. Product Ecosystem

PETORA INDONESIA dibangun berdasarkan integrasi beberapa domain bisnis.

### 2.1. Customer Ecosystem

Sistem yang digunakan pelanggan untuk:

- Mengelola akun.
- Mengelola profil.
- Mendaftarkan hewan.
- Memantau kesehatan hewan.
- Melakukan booking.
- Membeli produk.
- Melihat transaksi.
- Mengakses dokumen kesehatan.
- Mendapatkan notifikasi.
- Mengelola membership.

### 2.2. Petshop Commerce Ecosystem

Sistem perdagangan produk hewan:

- Product Catalog.
- Product Management.
- Shopping Cart.
- Checkout.
- Order Management.
- Payment Management.
- Shipping Management.
- Point of Sale.
- Inventory Management.
- Subscription Commerce.

### 2.3. Pet Care Ecosystem

Sistem operasional layanan:

- Service Catalog.
- Appointment Management.
- Grooming Management.
- Veterinary Management.
- Medical Records.
- Vaccination Management.
- Medication Management.
- Boarding Management.
- Staff Scheduling.
- Service Reporting.

### 2.4. Business Management Ecosystem

Sistem administrasi bisnis:

- Customer Relationship Management.
- Human Resource Management.
- Supplier Management.
- Procurement.
- Warehouse Management.
- Finance Management.
- Accounting.
- Marketing.
- Loyalty.
- Business Analytics.
- Multi-Branch Management.

---

## 3. User Roles & Access Management

PETORA menggunakan Role-Based Access Control (RBAC) dengan permission granular.

### 3.1. System Roles

| Role | Deskripsi |
|---|---|
| Platform Owner | Pemilik platform |
| Super Admin | Administrator tertinggi |
| Business Owner | Pemilik bisnis |
| Business Admin | Administrator bisnis |
| Branch Manager | Pengelola cabang |
| Operations Manager | Pengelola operasional |
| Veterinarian | Tenaga medis hewan |
| Veterinary Assistant | Asisten tenaga medis |
| Groomer | Petugas grooming |
| Boarding Staff | Petugas penitipan |
| Cashier | Petugas kasir |
| Inventory Staff | Petugas inventaris |
| Warehouse Staff | Petugas gudang |
| Procurement Staff | Petugas pengadaan |
| Finance Staff | Petugas keuangan |
| Accountant | Petugas akuntansi |
| Marketing Staff | Petugas pemasaran |
| Customer Service | Pelayanan pelanggan |
| Customer | Pemilik hewan |

Role dapat dikembangkan dan dikonfigurasi sesuai kebutuhan organisasi.

### 3.2. Permission Management

Permission tidak hanya ditentukan berdasarkan nama role.

Sistem mendukung:

- Module access.
- Create permission.
- Read permission.
- Update permission.
- Delete permission.
- Approve permission.
- Export permission.
- Financial permission.
- Medical permission.
- Branch-level permission.

Setiap pemeriksaan permission wajib dilakukan pada sisi server.

### 3.3. Multi-Organization & Multi-Branch Access

Sistem dirancang mendukung:

- Organisasi bisnis.
- Banyak cabang.
- Pengguna dengan akses satu atau beberapa cabang.
- Pengaturan data berdasarkan organisasi.
- Pengaturan inventaris per cabang.
- Laporan konsolidasi.
- Pengaturan operasional per cabang.

Data pelanggan dan hewan tetap memiliki identitas terpusat, sedangkan transaksi dan aktivitas operasional dapat dikaitkan dengan cabang yang bersangkutan.

---

## 4. Customer Portal

Customer Portal merupakan antarmuka utama pelanggan PETORA.

Pelanggan memiliki satu akun untuk mengakses seluruh kebutuhan Petshop dan Pet Care.

### 4.1. Customer Dashboard

Informasi:

- Ringkasan profil pelanggan.
- Total hewan terdaftar.
- Status kesehatan hewan.
- Jadwal kunjungan terdekat.
- Riwayat booking.
- Riwayat transaksi.
- Pesanan aktif.
- Notifikasi terbaru.
- Pengingat vaksinasi.
- Pengingat grooming.
- Pengingat obat.
- Membership.
- Loyalty points.
- Voucher aktif.
- Ringkasan pengeluaran.
- Rekomendasi produk dan layanan.

### 4.2. Customer Profile

- Personal information.
- Profile photo.
- Nama lengkap.
- Email.
- Nomor telepon.
- Alamat utama.
- Alamat tambahan.
- Kontak darurat.
- Preferensi komunikasi.
- Password management.
- Session management.
- Account security.
- Account deletion request.

### 4.3. Multiple Pet Management

Satu akun pelanggan dapat memiliki banyak hewan.

Setiap hewan memiliki:

- Pet ID.
- Nama.
- Foto.
- Jenis.
- Ras.
- Jenis kelamin.
- Tanggal lahir.
- Umur otomatis.
- Warna.
- Berat badan.
- Status sterilisasi.
- Microchip number.
- Informasi alergi.
- Kondisi khusus.
- Pola makan.
- Karakter.
- Perilaku.
- Catatan pemilik.
- Dokumen pendukung.

### 4.4. Digital Pet Identity

Fitur:

- Digital Pet ID Card.
- QR Code.
- Unique Pet Identifier.
- Pet Profile Link.
- Emergency Information.
- Owner Information.
- Medical Summary.

> QR Code tidak boleh membuka seluruh informasi pribadi secara publik. Akses terhadap informasi lengkap tetap memerlukan autentikasi dan otorisasi.

### 4.5. Customer Pet Health Dashboard

Fitur:

- Health Overview.
- Health Timeline.
- Weight Tracking.
- Vaccination Tracker.
- Medical History.
- Treatment History.
- Medication Tracker.
- Allergy Records.
- Nutrition Log.
- Activity History.
- Grooming History.
- Health Documents.
- Medical Attachments.
- Follow-up Schedule.

#### Weight Tracking

- Pencatatan berat badan.
- Grafik perkembangan.
- Riwayat pengukuran.
- Tanggal pengukuran.
- Identitas petugas.
- Catatan kondisi.

#### Vaccination Tracker

- Jenis vaksin.
- Tanggal pemberian.
- Nomor batch vaksin.
- Nama petugas.
- Jadwal berikutnya.
- Sertifikat vaksin.
- Status vaksinasi.

#### Medication Tracker

- Nama obat.
- Dosis sesuai resep.
- Frekuensi.
- Durasi.
- Waktu pemberian.
- Petugas pemberi.
- Catatan penggunaan.
- Status pengobatan.

#### Health Timeline

Semua aktivitas kesehatan dan perawatan ditampilkan berdasarkan waktu.

Contoh:

- Pemeriksaan.
- Diagnosis.
- Treatment.
- Vaksinasi.
- Pemberian obat.
- Grooming.
- Pengukuran berat badan.
- Kontrol lanjutan.

> Data medis harus dibuat atau diverifikasi oleh petugas yang berwenang.

### 4.6. Customer Booking Center

- Service catalog.
- Service detail.
- Service pricing.
- Available schedule.
- Pet selection.
- Staff selection jika diaktifkan.
- Appointment booking.
- Booking deposit.
- Booking confirmation.
- Rescheduling.
- Cancellation.
- Waiting list.
- Appointment tracking.
- Appointment history.
- Service feedback.

### 4.7. Customer Shopping Center

- Product catalog.
- Product search.
- Product filtering.
- Product sorting.
- Product details.
- Product variants.
- Wishlist.
- Shopping cart.
- Voucher.
- Discount.
- Checkout.
- Address management.
- Shipping selection.
- Payment.
- Order tracking.
- Purchase history.
- Reorder.

### 4.8. Customer Loyalty

- Membership.
- Membership tiers.
- Loyalty points.
- Point transactions.
- Reward catalog.
- Reward redemption.
- Voucher.
- Referral.
- Birthday rewards.
- Pet birthday rewards.
- Membership expiration.
- Loyalty history.

---

## 5. Petshop Commerce Management

### 5.1. Product Management

- Product CRUD.
- Product categories.
- Nested categories.
- Product brands.
- Product variants.
- SKU.
- Barcode.
- Product images.
- Product videos.
- Product descriptions.
- Product specifications.
- Purchase price.
- Selling price.
- Promotional price.
- Tax configuration.
- Product weight.
- Product dimensions.
- Product status.
- Featured products.
- Related products.
- Recommended products.

### 5.2. Product Categories

Kategori dapat memiliki struktur bertingkat.

Contoh:

- **Food**
  - Dog Food.
  - Cat Food.
  - Small Animal Food.
- **Accessories**
  - Collars.
  - Leashes.
  - Clothing.
- **Health**
  - Vitamins.
  - Supplements.
  - Pet Hygiene.
- **Grooming Supplies**
  - Shampoo.
  - Brushes.
  - Nail Clippers.
- Toys.
- Cages & Carriers.
- Litter & Hygiene.

### 5.3. Inventory Management

- Stock management.
- Stock reservation.
- Stock adjustment.
- Stock opname.
- Stock transfer.
- Minimum stock.
- Maximum stock.
- Stock movement.
- Stock valuation.
- Batch management.
- Expiration date tracking.
- Serial number tracking jika relevan.
- Inventory history.
- Low stock notification.
- Expired product alerts.
- Inventory reports.

### 5.4. Warehouse Management

- Multiple warehouses.
- Warehouse locations.
- Warehouse staff.
- Warehouse capacity.
- Stock per warehouse.
- Inter-warehouse transfer.
- Receiving.
- Dispatch.
- Stock reconciliation.

### 5.5. Point of Sale (POS)

- POS dashboard.
- Barcode scanner.
- Product search.
- Cart management.
- Quantity management.
- Item discount.
- Transaction discount.
- Tax calculation.
- Multiple payment methods.
- Cash payment.
- Non-cash payment.
- Split payment.
- Hold transaction.
- Resume transaction.
- Receipt printing.
- Transaction history.
- Refund.
- Void.
- Cashier shift.
- Cash drawer.
- Cash reconciliation.
- POS reporting.

### 5.6. Order Management

- Order creation.
- Order details.
- Order items.
- Order status.
- Order cancellation.
- Order fulfillment.
- Partial fulfillment.
- Refund.
- Return management.
- Order invoice.
- Order history.

**Order status:**

- Pending.
- Awaiting Payment.
- Paid.
- Processing.
- Ready for Pickup.
- Ready to Ship.
- Shipped.
- Completed.
- Cancelled.
- Failed.
- Refunded.
- Partially Refunded.

### 5.7. Shipping Management

- Shipping address.
- Shipping zones.
- Shipping methods.
- Shipping rates.
- Courier integration.
- Tracking number.
- Shipment tracking.
- Internal delivery.
- Store pickup.
- Delivery confirmation.

### 5.8. Subscription Commerce

- Recurring products.
- Subscription plans.
- Delivery frequency.
- Subscription schedules.
- Subscription status.
- Subscription renewal.
- Subscription pause.
- Subscription cancellation.
- Renewal notifications.
- Subscription history.

> Recurring charges must use explicit customer authorization and provider-supported payment mechanisms.

---

## 6. Pet Care Operations

### 6.1. Service Management

- Service categories.
- Service catalog.
- Service packages.
- Service pricing.
- Service duration.
- Supported pet species.
- Service requirements.
- Service add-ons.
- Service availability.
- Service capacity.
- Service status.

**Jenis layanan:**

- Grooming.
- Bathing.
- Nail Trimming.
- Ear Cleaning.
- Dental Care.
- Health Examination.
- Vaccination.
- Veterinary Treatment.
- Pet Boarding.
- Specialized Care.

### 6.2. Appointment Management

- Online booking.
- Admin booking.
- Walk-in booking.
- Calendar management.
- Daily calendar.
- Weekly calendar.
- Monthly calendar.
- Staff availability.
- Room availability.
- Service capacity.
- Appointment confirmation.
- Booking deposit.
- Rescheduling.
- Cancellation policy.
- Waiting list.
- Recurring appointment.
- Check-in.
- Check-out.
- Appointment history.

**Booking status:**

- Pending.
- Confirmed.
- Checked In.
- In Progress.
- Completed.
- Cancelled.
- No Show.

### 6.3. Grooming Management

- Grooming booking.
- Groomer assignment.
- Grooming checklist.
- Pre-service assessment.
- Coat condition.
- Skin condition.
- Behavior notes.
- Before photos.
- After photos.
- Products used.
- Service duration.
- Grooming notes.
- Customer approval.
- Grooming report.
- Grooming history.

### 6.4. Veterinary Management

- Patient registration.
- Visit management.
- Physical examination.
- Vital signs.
- Diagnosis.
- Treatment.
- Prescription.
- Medication.
- Laboratory requests.
- Laboratory results.
- Vaccination.
- Medical documents.
- Follow-up schedule.
- Clinical notes.
- Attending veterinarian.
- Medical history.

> Data medis harus dilindungi dengan kontrol akses khusus dan audit perubahan.

### 6.5. Boarding Management

- Boarding reservation.
- Room management.
- Kennel management.
- Availability calendar.
- Check-in.
- Check-out.
- Stay duration.
- Feeding schedule.
- Medication schedule.
- Daily activity.
- Daily photos.
- Behavior records.
- Emergency contact.
- Boarding reports.
- Additional charges.

---

## 7. Staff & Human Resource Management

### 7.1. Staff Management

- Staff profiles.
- Employment information.
- Position management.
- Department management.
- Skill management.
- Certification management.
- Staff documents.
- Employment status.
- Staff account.
- Staff permissions.

### 7.2. Scheduling Management

- Shift management.
- Work calendar.
- Attendance.
- Leave management.
- Holiday management.
- Staff availability.
- Staff assignment.
- Veterinarian schedules.
- Groomer schedules.
- Boarding schedules.

### 7.3. Performance Management

- Service completion.
- Staff productivity.
- Appointment punctuality.
- Customer feedback.
- Performance history.
- Workload analytics.

### 7.4. HR Management

- Employee records.
- Employment contracts.
- Leave requests.
- Attendance records.
- Shift reports.
- Payroll records.
- Payroll summaries.

> Payroll harus mendukung pengaturan hak akses khusus dan tidak otomatis mencakup seluruh kewajiban perpajakan atau ketenagakerjaan tanpa konfigurasi yang sesuai.

---

## 8. Supplier & Procurement Management

### 8.1. Supplier Management

- Supplier profiles.
- Supplier contacts.
- Supplier addresses.
- Supplier products.
- Supplier pricing.
- Supplier payment terms.
- Supplier documents.
- Supplier performance.
- Supplier transaction history.

### 8.2. Procurement Management

- Purchase requests.
- Purchase approvals.
- Purchase orders.
- Purchase order items.
- Goods receiving.
- Goods inspection.
- Supplier invoices.
- Purchase returns.
- Supplier payments.
- Procurement reports.

### 8.3. Procurement Workflow

```
Purchase Request → Approval → Purchase Order → Supplier → Goods Receiving → Inventory Update → Supplier Invoice → Payment
```

---

## 9. Finance Management

### 9.1. Financial Management

- Revenue management.
- Expense management.
- Operating costs.
- Customer payments.
- Supplier payments.
- Refunds.
- Receivables.
- Payables.
- Cash flow.
- Cash reconciliation.
- Financial categories.
- Financial attachments.
- Financial reports.

### 9.2. Revenue Management

Pendapatan dapat dikelompokkan berdasarkan:

- Product sales.
- Grooming services.
- Veterinary services.
- Boarding services.
- Other services.

### 9.3. Expense Management

- Operational expenses.
- Utilities.
- Rent.
- Employee expenses.
- Procurement expenses.
- Marketing expenses.
- Maintenance expenses.
- Other expenses.

### 9.4. Financial Reporting

- Daily revenue.
- Monthly revenue.
- Annual revenue.
- Expense reports.
- Cash flow reports.
- Profit and loss.
- Payment reconciliation.
- Branch financial reports.

---

## 10. Accounting Management

Modul akuntansi menggunakan pendekatan double-entry bookkeeping.

Fitur:

- Chart of Accounts.
- Account categories.
- Journal entries.
- Journal entry lines.
- General ledger.
- Trial balance.
- Balance sheet.
- Income statement.
- Cash flow statement.
- Accounting periods.
- Period closing.
- Financial adjustments.
- Audit trail.

> Setiap jurnal harus menjaga prinsip debit dan kredit seimbang.

> Transaksi keuangan yang sudah diposting tidak boleh dihapus secara langsung. Koreksi dilakukan melalui mekanisme reversal atau adjustment yang tercatat.

---

## 11. Customer Relationship Management (CRM)

Fitur:

- Customer segmentation.
- Customer tags.
- Customer notes.
- Customer activity.
- Purchase history.
- Service history.
- Customer lifetime value.
- Customer retention.
- Customer feedback.
- Customer communication history.
- Customer follow-up.
- Customer support.

**Segmentasi:**

- New Customers.
- Active Customers.
- Loyal Customers.
- Inactive Customers.
- High Value Customers.
- Service-Oriented Customers.
- Product-Oriented Customers.

---

## 12. Marketing & Loyalty Management

### 12.1. Marketing

- Campaign management.
- Promotion management.
- Discount management.
- Coupon management.
- Voucher management.
- Customer segmentation.
- Email campaigns.
- WhatsApp campaigns.
- Referral campaigns.
- Birthday campaigns.
- Pet birthday campaigns.
- Abandoned cart campaigns.
- Marketing analytics.

### 12.2. Loyalty

- Membership plans.
- Membership tiers.
- Point earning rules.
- Point redemption.
- Reward catalog.
- Reward transactions.
- Referral rewards.
- Member benefits.
- Membership history.

> Seluruh promosi harus mendukung pengaturan masa berlaku, kuota, batas penggunaan, dan syarat transaksi.

---

## 13. Review & Feedback Management

- Product reviews.
- Service reviews.
- Customer ratings.
- Review moderation.
- Review replies.
- Feedback forms.
- Complaint management.
- Customer satisfaction reports.

> Review dapat dikaitkan dengan transaksi atau layanan yang benar-benar dilakukan untuk meningkatkan validitas ulasan.

---

## 14. Notification & Automation Engine

### 14.1. Notification Channels

- In-app notifications.
- Email notifications.
- WhatsApp integration.
- Push notifications.

### 14.2. Automated Notifications

- Registration confirmation.
- Email verification.
- Booking confirmation.
- Appointment reminders.
- Grooming completion.
- Vaccination reminders.
- Medication reminders.
- Payment confirmation.
- Order status updates.
- Shipping updates.
- Low stock alerts.
- Expiration alerts.
- Membership updates.

### 14.3. Automation Engine

- Event-based automation.
- Scheduled automation.
- Conditional workflows.
- Notification templates.
- Retry mechanisms.
- Failed job monitoring.
- Job execution history.
- Automation logs.

**Contoh workflow:**

Ketika vaksinasi mendekati jadwal berikutnya, sistem membuat reminder dan mengirimkan notifikasi berdasarkan preferensi komunikasi pelanggan.

---

## 15. Business Intelligence & Analytics

### 15.1. Sales Analytics

- Gross sales.
- Net sales.
- Revenue.
- Total orders.
- Average order value.
- Best-selling products.
- Category performance.
- Sales trends.
- Sales comparison.
- Sales by branch.

### 15.2. Pet Care Analytics

- Total appointments.
- Completed appointments.
- Cancelled appointments.
- Popular services.
- Revenue per service.
- Staff utilization.
- Room utilization.
- Average service duration.

### 15.3. Customer Analytics

- Total customers.
- New customers.
- Active customers.
- Repeat purchase rate.
- Customer retention.
- Customer lifetime value.
- Customer acquisition.
- Customer segmentation.

### 15.4. Inventory Analytics

- Inventory valuation.
- Low stock.
- Expired products.
- Fast-moving products.
- Slow-moving products.
- Inventory turnover.
- Stock adjustment reports.

### 15.5. Financial Analytics

- Revenue.
- Expenses.
- Gross profit.
- Net profit.
- Cash flow.
- Outstanding receivables.
- Outstanding payables.
- Branch profitability.

---

## 16. Multi-Branch Management

PETORA dirancang mendukung pengelolaan beberapa cabang bisnis.

Fitur:

- Organization management.
- Branch management.
- Branch profiles.
- Branch operating hours.
- Branch employees.
- Branch permissions.
- Branch inventory.
- Branch POS.
- Branch appointments.
- Branch services.
- Branch financial reports.
- Inter-branch stock transfers.
- Consolidated reporting.

> Data harus memiliki batas organisasi yang jelas untuk mencegah akses silang antarorganisasi.

---

## 17. System Administration

### 17.1. General Settings

- Business profile.
- Company logo.
- Branding.
- Contact information.
- Business address.
- Operating hours.
- Currency.
- Timezone.
- Language.
- Tax settings.

### 17.2. Operational Settings

- Booking configuration.
- Cancellation policies.
- Service configuration.
- Inventory settings.
- POS settings.
- Payment settings.
- Invoice settings.
- Shipping settings.

### 17.3. Security Settings

- User management.
- Role management.
- Permission management.
- Session management.
- Login history.
- Audit logs.
- Account security.
- Access policies.

### 17.4. Integration Settings

- Email provider.
- WhatsApp provider.
- Payment gateway.
- Shipping provider.
- File storage.
- Analytics integration.
- External API integrations.

### 17.5. Platform Maintenance

- System health.
- Background job monitoring.
- Error monitoring.
- Database backup.
- Database restore procedures.
- Maintenance mode.
- Application logs.

---

## 18. Technology Stack

| Technology | Responsibility |
|---|---|
| Next.js 16 | Full-stack web framework |
| React | UI library |
| TypeScript | Type-safe development |
| Tailwind CSS | Styling |
| shadcn/ui | UI component system |
| Drizzle ORM | Database ORM |
| PostgreSQL | Relational database |
| Better Auth | Authentication |
| Zod | Data validation |
| React Hook Form | Form management |
| TanStack Table | Data tables |
| Recharts | Analytics visualization |
| date-fns | Date utilities |
| Zustand | Client-side state |
| Lucide React | Icon system |

### 18.1. Supporting Infrastructure

| Technology | Purpose |
|---|---|
| S3-compatible storage | File storage |
| Resend | Email delivery |
| Redis | Caching and job coordination |
| Background worker | Scheduled and asynchronous jobs |
| Payment Gateway | Online payments |
| Shipping API | Delivery integration |
| WhatsApp Business API | Customer notifications |
| Sentry | Error monitoring |
| Vitest | Unit and integration testing |
| Playwright | End-to-end testing |

> Supporting infrastructure diintegrasikan sesuai kebutuhan deployment dan provider yang dipilih.

---

## 19. System Architecture

PETORA menggunakan pendekatan Modular Monolith dengan domain boundaries yang jelas.

**Prinsip:**

- Single repository.
- Single primary application.
- Centralized database.
- Modular business domains.
- Server-side authorization.
- Type-safe database operations.
- Domain-oriented services.
- Reusable UI components.
- Background job processing.
- Auditable business operations.

### 19.1. Application Layers

**Presentation Layer:**

- Next.js App Router.
- React Server Components.
- Client Components.
- shadcn/ui.

**Application Layer:**

- Server Actions.
- Route Handlers.
- Application Services.
- Business Workflows.

**Domain Layer:**

- Customer Domain.
- Pet Domain.
- Commerce Domain.
- Pet Care Domain.
- Medical Domain.
- Finance Domain.
- Inventory Domain.

**Infrastructure Layer:**

- Drizzle ORM.
- PostgreSQL.
- Storage.
- Payment Providers.
- Notification Providers.
- Background Jobs.

### 19.2. Data Flow

```
Customer Interface → Server Action / Route Handler → Authentication → Authorization → Validation → Business Service → Drizzle ORM → PostgreSQL
```

> Semua operasi penting harus melewati validasi dan otorisasi server.

---

## 20. Repository Structure

```
petora-indonesia/
│
├── public/
│   ├── images/
│   ├── icons/
│   └── fonts/
│
├── drizzle/
│   └── migrations/
│
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── AUTHENTICATION.md
│   ├── AUTHORIZATION.md
│   ├── CUSTOMER-PORTAL.md
│   ├── PET-MANAGEMENT.md
│   ├── PET-HEALTH.md
│   ├── PETSHOP-COMMERCE.md
│   ├── INVENTORY.md
│   ├── WAREHOUSE.md
│   ├── POS.md
│   ├── PET-CARE.md
│   ├── APPOINTMENT.md
│   ├── MEDICAL-RECORDS.md
│   ├── GROOMING.md
│   ├── BOARDING.md
│   ├── STAFF-MANAGEMENT.md
│   ├── SUPPLIER.md
│   ├── PROCUREMENT.md
│   ├── FINANCE.md
│   ├── ACCOUNTING.md
│   ├── CRM.md
│   ├── MARKETING.md
│   ├── LOYALTY.md
│   ├── NOTIFICATIONS.md
│   ├── AUTOMATION.md
│   ├── ANALYTICS.md
│   ├── MULTI-BRANCH.md
│   ├── API.md
│   ├── SECURITY.md
│   ├── TESTING.md
│   └── DEPLOYMENT.md
│
├── src/
│   ├── app/
│   │   ├── (marketing)/
│   │   ├── (auth)/
│   │   ├── (customer)/
│   │   ├── (staff)/
│   │   ├── (admin)/
│   │   ├── (platform)/
│   │   └── api/
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── shared/
│   │   ├── layouts/
│   │   ├── navigation/
│   │   ├── dashboard/
│   │   ├── data-table/
│   │   └── forms/
│   │
│   ├── modules/
│   │   ├── auth/
│   │   ├── organizations/
│   │   ├── branches/
│   │   ├── customers/
│   │   ├── pets/
│   │   ├── pet-health/
│   │   ├── medical-records/
│   │   ├── vaccinations/
│   │   ├── medications/
│   │   ├── grooming/
│   │   ├── boarding/
│   │   ├── services/
│   │   ├── appointments/
│   │   ├── products/
│   │   ├── categories/
│   │   ├── brands/
│   │   ├── inventory/
│   │   ├── warehouses/
│   │   ├── suppliers/
│   │   ├── procurement/
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── orders/
│   │   ├── payments/
│   │   ├── shipping/
│   │   ├── pos/
│   │   ├── finance/
│   │   ├── accounting/
│   │   ├── staff/
│   │   ├── scheduling/
│   │   ├── attendance/
│   │   ├── payroll/
│   │   ├── crm/
│   │   ├── loyalty/
│   │   ├── marketing/
│   │   ├── promotions/
│   │   ├── reviews/
│   │   ├── notifications/
│   │   ├── automation/
│   │   ├── reports/
│   │   ├── analytics/
│   │   ├── integrations/
│   │   └── settings/
│   │
│   ├── db/
│   │   ├── index.ts
│   │   ├── schema/
│   │   ├── relations.ts
│   │   ├── seed.ts
│   │   └── queries/
│   │
│   ├── server/
│   │   ├── actions/
│   │   ├── queries/
│   │   ├── services/
│   │   ├── policies/
│   │   ├── workflows/
│   │   └── jobs/
│   │
│   ├── lib/
│   │   ├── auth/
│   │   ├── permissions/
│   │   ├── validations/
│   │   ├── storage/
│   │   ├── payments/
│   │   ├── notifications/
│   │   ├── integrations/
│   │   ├── observability/
│   │   └── utils/
│   │
│   ├── hooks/
│   ├── types/
│   └── config/
│
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── e2e/
│   └── fixtures/
│
├── .env.example
├── .gitignore
├── components.json
├── drizzle.config.ts
├── next.config.ts
├── package.json
├── tsconfig.json
└── README.md
```

> Setiap modul dapat memiliki subdirektori `components/`, `schemas/`, `actions/`, `queries/`, `services/`, `types/`, dan `index.ts` sesuai kebutuhan.

---

## 21. Database Architecture

Database menggunakan PostgreSQL dengan Drizzle ORM.

### 21.1. Authentication & Authorization

- `user`
- `session`
- `account`
- `verification`
- `roles`
- `permissions`
- `role_permissions`
- `user_roles`
- `organizations`
- `organization_members`
- `branches`
- `branch_members`

Tabel autentikasi mengikuti schema yang dihasilkan dan diperlukan oleh Better Auth. Tabel tambahan digunakan untuk kebutuhan organisasi dan otorisasi bisnis.

### 21.2. Customer Domain

- `customer_profiles`
- `customer_addresses`
- `customer_contacts`
- `customer_preferences`
- `customer_tags`
- `customer_notes`
- `customer_segments`

### 21.3. Pet Domain

- `pets`
- `pet_species`
- `pet_breeds`
- `pet_weights`
- `pet_health_profiles`
- `pet_allergies`
- `pet_medications`
- `pet_documents`
- `pet_photos`
- `pet_identifiers`

### 21.4. Medical Domain

- `medical_records`
- `medical_diagnoses`
- `medical_treatments`
- `vital_signs`
- `prescriptions`
- `prescription_items`
- `vaccinations`
- `vaccination_types`
- `laboratory_requests`
- `laboratory_results`
- `medical_attachments`
- `health_followups`

### 21.5. Grooming & Boarding Domain

- `grooming_records`
- `grooming_checklists`
- `grooming_photos`
- `grooming_products`
- `boarding_rooms`
- `boarding_reservations`
- `boarding_stays`
- `boarding_logs`
- `boarding_feeding_schedules`

### 21.6. Commerce Domain

- `products`
- `product_categories`
- `product_brands`
- `product_variants`
- `product_images`
- `product_attributes`
- `carts`
- `cart_items`
- `wishlists`
- `wishlist_items`
- `orders`
- `order_items`
- `order_status_history`
- `returns`
- `return_items`

### 21.7. Inventory & Warehouse Domain

- `warehouses`
- `warehouse_locations`
- `inventory`
- `inventory_batches`
- `stock_movements`
- `stock_adjustments`
- `stock_transfers`
- `stock_transfer_items`
- `stock_reservations`
- `stock_counts`
- `stock_count_items`

### 21.8. Pet Care Domain

- `services`
- `service_categories`
- `service_packages`
- `service_addons`
- `appointments`
- `appointment_services`
- `appointment_staff`
- `appointment_status_history`
- `service_records`
- `service_feedback`

### 21.9. Payment & Shipping Domain

- `payments`
- `payment_transactions`
- `payment_refunds`
- `payment_webhook_events`
- `shipments`
- `shipment_tracking`
- `shipping_methods`
- `shipping_zones`

### 21.10. POS Domain

- `pos_sessions`
- `pos_transactions`
- `pos_transaction_items`
- `pos_payments`
- `cash_drawers`
- `cash_movements`

### 21.11. Supplier & Procurement Domain

- `suppliers`
- `supplier_products`
- `purchase_requests`
- `purchase_request_items`
- `purchase_orders`
- `purchase_order_items`
- `goods_receipts`
- `goods_receipt_items`
- `supplier_invoices`
- `supplier_payments`
- `purchase_returns`

### 21.12. Staff & HR Domain

- `staff_profiles`
- `staff_departments`
- `staff_positions`
- `staff_skills`
- `staff_certifications`
- `staff_shifts`
- `staff_attendance`
- `staff_leaves`
- `staff_documents`
- `payroll_records`

### 21.13. Finance & Accounting Domain

- `expense_categories`
- `expenses`
- `financial_accounts`
- `cash_transactions`
- `accounts`
- `journal_entries`
- `journal_entry_lines`
- `accounting_periods`
- `financial_adjustments`

### 21.14. CRM & Loyalty Domain

- `loyalty_accounts`
- `loyalty_transactions`
- `membership_plans`
- `membership_tiers`
- `customer_memberships`
- `reward_catalog`
- `reward_redemptions`
- `referrals`
- `customer_interactions`

### 21.15. Marketing Domain

- `campaigns`
- `promotions`
- `coupons`
- `coupon_redemptions`
- `marketing_templates`
- `campaign_recipients`

### 21.16. Notification & Automation Domain

- `notifications`
- `notification_preferences`
- `notification_templates`
- `automation_rules`
- `automation_executions`
- `scheduled_jobs`
- `job_execution_logs`

### 21.17. Administration & Audit Domain

- `audit_logs`
- `system_settings`
- `branch_settings`
- `integration_settings`
- `login_history`
- `file_metadata`

### Database Standards

- Primary key menggunakan identifier yang konsisten.
- Foreign key diterapkan pada seluruh relasi yang relevan.
- Unique constraints diterapkan untuk identitas bisnis yang harus unik.
- Index digunakan pada kolom pencarian dan relasi.
- Monetary values menggunakan tipe `numeric`/`decimal`, bukan floating point.
- Timestamp disimpan secara konsisten dan ditampilkan sesuai timezone.
- Transaksi stok dan keuangan harus bersifat auditable.
- Penghapusan data menggunakan kebijakan yang mempertahankan integritas riwayat.
- Data organisasi dan cabang memiliki pembatasan akses yang jelas.

---

## 22. Business Workflow Integration

Seluruh domain harus saling terhubung.

### 22.1. Customer to Pet Health

```
Customer Registration → Pet Registration → Pet Profile → Health Monitoring → Medical Records → Health Timeline → Customer Notification
```

### 22.2. Booking to Pet Care

```
Service Selection → Pet Selection → Schedule Selection → Appointment → Staff Assignment → Check-in → Service Execution → Service Record → Payment → Pet History Update
```

### 22.3. Product Commerce

```
Product Catalog → Cart → Checkout → Payment → Order Processing → Inventory Deduction → Shipping → Order Completion
```

### 22.4. POS Commerce

```
Product Scanning → Cart → Discount → Payment → POS Transaction → Inventory Deduction → Receipt → Cash Reconciliation
```

### 22.5. Procurement

```
Stock Alert → Purchase Request → Approval → Purchase Order → Goods Receiving → Inventory Update → Supplier Invoice → Payment
```

### 22.6. Finance Integration

```
Commerce Transaction / Service Transaction / Procurement Transaction → Financial Event → Journal Processing → General Ledger → Financial Reports
```

> Semua proses yang memengaruhi stok, pembayaran, dan jurnal keuangan harus memiliki mekanisme konsistensi data dan idempotensi untuk mencegah transaksi ganda.

---

## 23. Environment Configuration

Buat file `.env` berdasarkan `.env.example`.

```dotenv
# Application
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Database
DATABASE_URL=

# Better Auth
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=

# Redis
REDIS_URL=

# Storage
STORAGE_ENDPOINT=
STORAGE_REGION=
STORAGE_BUCKET=
STORAGE_ACCESS_KEY=
STORAGE_SECRET_KEY=

# Email
RESEND_API_KEY=
EMAIL_FROM=

# Payment Gateway
PAYMENT_API_KEY=
PAYMENT_WEBHOOK_SECRET=

# WhatsApp Integration
WHATSAPP_API_URL=
WHATSAPP_API_TOKEN=

# Shipping Integration
SHIPPING_API_KEY=

# Observability
SENTRY_DSN=
```

> Konfigurasi aktual harus mengikuti provider dan adapter yang digunakan. Semua secret harus disimpan dalam secret manager atau environment variables yang aman.

---

## 24. Installation & Development

### Requirements

- Node.js LTS yang kompatibel dengan Next.js 16.
- pnpm.
- PostgreSQL.
- Redis untuk background job dan caching jika digunakan.
- Git.

### Clone Repository

```bash
git clone <repository-url>
cd petora-indonesia
```

### Install Dependencies

```bash
pnpm install
```

### Setup Environment

```bash
cp .env.example .env
```

Isi konfigurasi database, autentikasi, dan integrasi.

### Database Migration

```bash
pnpm drizzle-kit generate
pnpm drizzle-kit migrate
```

### Run Development Server

```bash
pnpm dev
```

Akses: [http://localhost:3000](http://localhost:3000)

### Additional Commands

```bash
# Development
pnpm dev

# Production build
pnpm build

# Production server
pnpm start

# Lint
pnpm lint

# Type checking
pnpm exec tsc --noEmit

# Generate migration
pnpm drizzle-kit generate

# Apply migration
pnpm drizzle-kit migrate

# Inspect database
pnpm drizzle-kit studio
```

> Perintah tambahan harus disesuaikan dengan scripts yang benar-benar didefinisikan di `package.json`.

---

## 25. Security Architecture

Keamanan merupakan bagian fundamental PETORA.

### Authentication

- Better Auth.
- Secure session management.
- Email verification.
- Password reset.
- Session revocation.
- Secure cookie configuration.
- Optional two-factor authentication.

### Authorization

- Role-Based Access Control.
- Permission-based access.
- Organization-level isolation.
- Branch-level isolation.
- Pet ownership validation.
- Medical record access policies.
- Financial permission policies.

### Data Protection

- Server-side validation.
- Secure file uploads.
- File access control.
- Rate limiting.
- CSRF protection sesuai kebutuhan mekanisme autentikasi.
- Secure HTTP headers.
- Sensitive data protection.
- Audit logging.
- Database backup.

### Financial Security

- Payment webhook signature verification.
- Idempotency keys.
- Transaction integrity.
- Refund authorization.
- Cash reconciliation.
- Immutable posted financial records.

### Medical Data Security

- Authorized medical access.
- Medical record audit trail.
- Controlled document access.
- Verified medical updates.
- Restricted diagnosis modification.
- Customer access to permitted records.

---

## 26. Testing Strategy

Pengujian dilakukan pada seluruh domain.

| Testing | Tools | Tujuan |
|---|---|---|
| Unit Testing | Vitest | Business logic |
| Integration Testing | Vitest | Database dan integrasi |
| Component Testing | Testing Library | UI behavior |
| E2E Testing | Playwright | User workflows |
| Security Testing | Automated & manual | Access control |
| Performance Testing | Load testing tools | System performance |

### Critical Test Scenarios

- Authentication.
- RBAC.
- Organization isolation.
- Branch isolation.
- Pet ownership.
- Medical record access.
- Appointment conflicts.
- Inventory consistency.
- Payment processing.
- Refund processing.
- POS reconciliation.
- Procurement workflow.
- Accounting balance.
- Notification delivery.
- Background job retries.

---

## 27. Production Deployment

PETORA dirancang untuk deployment production dengan pemisahan environment.

### Environments

- Development.
- Testing.
- Staging.
- Production.

### Infrastructure

| Component | Purpose |
|---|---|
| Next.js Hosting | Application runtime |
| PostgreSQL | Primary database |
| Redis | Cache and job coordination |
| Object Storage | Images and documents |
| Background Workers | Scheduled processing |
| Email Provider | Email notifications |
| Payment Gateway | Financial transactions |
| WhatsApp Provider | Customer communication |
| Monitoring | Application health |
| Backup System | Data recovery |

### Production Requirements

- HTTPS.
- Secure environment variables.
- Database migrations.
- Database backups.
- Restore testing.
- Monitoring.
- Error tracking.
- Rate limiting.
- Worker monitoring.
- Payment webhook verification.
- Database connection management.
- Access control verification.
- Disaster recovery procedures.

---

## 28. Development Standards

### TypeScript

Gunakan strict mode dan hindari penggunaan `any` tanpa alasan teknis.

### Components

- Server Components sebagai default.
- Client Components hanya untuk interaksi yang diperlukan.
- Reusable UI.
- Consistent design system.
- Responsive layouts.
- Accessible interfaces.

### Backend

- Business logic berada dalam service layer.
- Query database dipisahkan dari UI.
- Gunakan transaksi untuk operasi yang saling terkait.
- Validasi input menggunakan Zod.
- Otorisasi dijalankan pada server.
- Hindari ketergantungan antar-modul yang tidak diperlukan.

### Database

- Gunakan Drizzle ORM.
- Gunakan migration.
- Terapkan foreign key.
- Terapkan index.
- Terapkan database constraints.
- Gunakan `numeric` untuk nilai uang.
- Terapkan audit trail pada operasi penting.

### Naming Convention

| Element | Convention |
|---|---|
| Folder | kebab-case |
| React Component | PascalCase |
| Function | camelCase |
| Variable | camelCase |
| Constant | UPPER_SNAKE_CASE |
| Database table | snake_case |
| Database column | snake_case |
| TypeScript type | PascalCase |

---

## 29. Documentation Structure

Dokumentasi teknis dipisahkan agar README utama tetap menjadi pusat informasi proyek.

```
docs/
├── ARCHITECTURE.md
├── DATABASE.md
├── AUTHENTICATION.md
├── AUTHORIZATION.md
├── CUSTOMER-PORTAL.md
├── PET-MANAGEMENT.md
├── PET-HEALTH.md
├── PETSHOP-COMMERCE.md
├── INVENTORY.md
├── WAREHOUSE.md
├── POS.md
├── PET-CARE.md
├── APPOINTMENT.md
├── MEDICAL-RECORDS.md
├── GROOMING.md
├── BOARDING.md
├── STAFF-MANAGEMENT.md
├── SUPPLIER.md
├── PROCUREMENT.md
├── FINANCE.md
├── ACCOUNTING.md
├── CRM.md
├── MARKETING.md
├── LOYALTY.md
├── NOTIFICATIONS.md
├── AUTOMATION.md
├── ANALYTICS.md
├── MULTI-BRANCH.md
├── API.md
├── SECURITY.md
├── TESTING.md
└── DEPLOYMENT.md
```

---

## 30. Product Completion Standards

PETORA dikembangkan dengan cakupan fitur lengkap. Setiap domain harus memenuhi standar implementasi sebelum dinyatakan selesai.

**Standar penyelesaian modul:**

1. Database schema tersedia.
2. Relasi database telah ditentukan.
3. Zod validation tersedia.
4. Business logic telah diimplementasikan.
5. Server-side authorization tersedia.
6. User interface tersedia.
7. Error handling tersedia.
8. Loading dan empty states tersedia.
9. Audit trail diterapkan untuk operasi penting.
10. Unit dan integration tests tersedia.
11. E2E tests untuk alur bisnis kritis tersedia.
12. Dokumentasi teknis diperbarui.

> Status fitur harus mencerminkan kondisi implementasi sebenarnya, bukan hanya keberadaan desain atau halaman.

---

## 31. Product Scope

PETORA bukan aplikasi dengan cakupan terbatas pada transaksi dan booking.

Seluruh domain berikut merupakan bagian dari cakupan produk:

| No. | Domain | Status Cakupan |
|---|---|---|
| 1 | Authentication & Authorization | Included |
| 2 | Organization Management | Included |
| 3 | Multi-Branch Management | Included |
| 4 | Customer Management | Included |
| 5 | Pet Management | Included |
| 6 | Digital Pet Identity | Included |
| 7 | Pet Health Dashboard | Included |
| 8 | Medical Records | Included |
| 9 | Vaccination Management | Included |
| 10 | Medication Management | Included |
| 11 | Petshop Commerce | Included |
| 12 | Product Management | Included |
| 13 | Inventory Management | Included |
| 14 | Warehouse Management | Included |
| 15 | Point of Sale | Included |
| 16 | Order Management | Included |
| 17 | Payment Management | Included |
| 18 | Shipping Management | Included |
| 19 | Subscription Commerce | Included |
| 20 | Service Management | Included |
| 21 | Appointment Management | Included |
| 22 | Grooming Management | Included |
| 23 | Veterinary Management | Included |
| 24 | Boarding Management | Included |
| 25 | Staff Management | Included |
| 26 | Human Resource Management | Included |
| 27 | Supplier Management | Included |
| 28 | Procurement Management | Included |
| 29 | Finance Management | Included |
| 30 | Accounting Management | Included |
| 31 | CRM | Included |
| 32 | Loyalty Program | Included |
| 33 | Marketing Management | Included |
| 34 | Review Management | Included |
| 35 | Notification Engine | Included |
| 36 | Automation Engine | Included |
| 37 | Analytics & Business Intelligence | Included |
| 38 | System Administration | Included |
| 39 | Audit & Security | Included |
| 40 | Integration Management | Included |

> Tidak ada pembagian MVP dan fitur lanjutan dalam definisi cakupan produk ini. Seluruh domain di atas termasuk dalam spesifikasi produk PETORA. Implementasi tetap dilakukan melalui urutan dependensi teknis yang terstruktur.

---

## 32. Contribution Guidelines

Kontribusi harus mengikuti standar pengembangan proyek.

### Branch Naming

```
feature/pet-health-dashboard
feature/inventory-management
feature/appointment-system
fix/payment-validation
refactor/customer-module
docs/database-architecture
```

### Commit Convention

```
feat: add pet health dashboard
fix: resolve appointment scheduling conflict
refactor: improve inventory service
docs: update database documentation
test: add payment integration tests
chore: update project dependencies
```

### Pull Request

Setiap Pull Request harus mencakup:

- Deskripsi perubahan.
- Domain yang terdampak.
- Database migration jika diperlukan.
- Pengujian yang dilakukan.
- Screenshot UI jika terdapat perubahan tampilan.
- Dampak terhadap permission dan keamanan.

---

## 33. License

Lisensi proyek ditentukan oleh pemilik PETORA INDONESIA.

Penggunaan, distribusi, modifikasi, dan komersialisasi kode mengikuti lisensi resmi yang ditetapkan pada repository.

---

## 34. Brand Identity

**PETORA INDONESIA**

> One Platform. Complete Pet Care Ecosystem.

PETORA hadir untuk mengintegrasikan kebutuhan pemilik hewan dan pengelola bisnis dalam satu ekosistem digital yang modern, terstruktur, dan berkelanjutan.

Mulai dari pembelian produk, pemesanan layanan, perawatan, pemeriksaan kesehatan, hingga pemantauan perkembangan hewan, semuanya terhubung dalam satu platform.

**PETORA INDONESIA — Better Care, Better Business, Happier Pets.**

---

© PETORA INDONESIA. All Rights Reserved.
