"use client";

import { useMemo, useState } from "react";
import styles from "./demo.module.css";

type Currency = "USD" | "CDF";
type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  currency: Currency;
  stock: number;
  unit: string;
};
type Sale = {
  id: number;
  productName: string;
  quantity: number;
  total: number;
  currency: Currency;
  time: string;
};
type Expense = {
  id: number;
  label: string;
  amount: number;
  currency: Currency;
};

const initialProducts: Product[] = [
  { id: 1, name: "Riz parfumé 25 kg", category: "Céréales", price: 32, currency: "USD", stock: 11, unit: "sac" },
  { id: 2, name: "Huile végétale 5 L", category: "Huiles", price: 12.5, currency: "USD", stock: 18, unit: "bidon" },
  { id: 3, name: "Sucre 1 kg", category: "Épicerie", price: 2.5, currency: "USD", stock: 28, unit: "paquet" },
  { id: 4, name: "Eau 1,5 L", category: "Boissons", price: 2800, currency: "CDF", stock: 45, unit: "bouteille" },
  { id: 5, name: "Boisson gazeuse", category: "Boissons", price: 1800, currency: "CDF", stock: 36, unit: "bouteille" },
  { id: 6, name: "Farine de maïs 5 kg", category: "Céréales", price: 7.5, currency: "USD", stock: 9, unit: "sac" },
];

const initialExpenses: Expense[] = [
  { id: 1, label: "Transport des marchandises", amount: 8, currency: "USD" },
  { id: 2, label: "Électricité", amount: 12000, currency: "CDF" },
];

function money(amount: number, currency: Currency) {
  return new Intl.NumberFormat("fr-CD", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "USD" ? 2 : 0,
  }).format(amount);
}

export default function DemoWorkspace() {
  const [tab, setTab] = useState<"overview" | "products" | "sales" | "expenses">("overview");
  const [products, setProducts] = useState(initialProducts);
  const [sales, setSales] = useState<Sale[]>([
    { id: 1, productName: "Sucre 1 kg", quantity: 2, total: 5, currency: "USD", time: "09:12" },
    { id: 2, productName: "Eau 1,5 L", quantity: 3, total: 8400, currency: "CDF", time: "09:35" },
    { id: 3, productName: "Riz parfumé 25 kg", quantity: 1, total: 32, currency: "USD", time: "10:04" },
  ]);
  const [expenses, setExpenses] = useState(initialExpenses);
  const [selectedProduct, setSelectedProduct] = useState("1");
  const [quantity, setQuantity] = useState("1");
  const [expenseLabel, setExpenseLabel] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseCurrency, setExpenseCurrency] = useState<Currency>("USD");
  const [notice, setNotice] = useState("");

  const totals = useMemo(() => ({
    USD: sales.filter((s) => s.currency === "USD").reduce((sum, s) => sum + s.total, 0),
    CDF: sales.filter((s) => s.currency === "CDF").reduce((sum, s) => sum + s.total, 0),
  }), [sales]);

  const selected = products.find((p) => p.id === Number(selectedProduct));

  function recordSale() {
    const qty = Number(quantity);
    if (!selected || !Number.isInteger(qty) || qty <= 0) {
      setNotice("Choisissez un produit et une quantité entière valide.");
      return;
    }
    if (qty > selected.stock) {
      setNotice("Stock insuffisant pour cette vente.");
      return;
    }
    const now = new Intl.DateTimeFormat("fr-CD", { hour: "2-digit", minute: "2-digit" }).format(new Date());
    setSales((current) => [{
      id: Date.now(),
      productName: selected.name,
      quantity: qty,
      total: selected.price * qty,
      currency: selected.currency,
      time: now,
    }, ...current]);
    setProducts((current) => current.map((p) => p.id === selected.id ? { ...p, stock: p.stock - qty } : p));
    setNotice("Vente enregistrée. Le stock a été mis à jour.");
    setQuantity("1");
  }

  function recordExpense() {
    const amount = Number(expenseAmount);
    if (!expenseLabel.trim() || !Number.isFinite(amount) || amount <= 0) {
      setNotice("Saisissez un libellé et un montant supérieur à zéro.");
      return;
    }
    setExpenses((current) => [{ id: Date.now(), label: expenseLabel.trim(), amount, currency: expenseCurrency }, ...current]);
    setExpenseLabel("");
    setExpenseAmount("");
    setNotice("Dépense ajoutée à la démonstration.");
  }

  const lowStock = products.filter((p) => p.stock <= 10);

  return (
    <main className={styles.page}>
      <div className={styles.topbar}>
        <div className={styles.brand}>
          <span className={styles.brandMark}>U</span>
          <span><strong>UNIVORA BUSINESS</strong><small>Gestion commerciale simplifiée</small></span>
        </div>
        <div className={styles.topMeta}><span className={styles.demoPill}>MODE DÉMONSTRATION</span><span className={styles.shopName}>Alimentation Mbuyi · Gombe</span></div>
      </div>

      <div className={styles.content}>
        <header className={styles.heading}>
          <div><p className={styles.eyebrow}>ESPACE DE GESTION · KINSHASA</p><h1>Bonjour, bienvenue 👋</h1><p className={styles.subheading}>Voici un aperçu de l'activité de votre boutique.</p></div>
          <div className={styles.dateBox}><span>JOUR DE DÉMONSTRATION</span><strong>{new Intl.DateTimeFormat("fr-CD", { dateStyle: "full" }).format(new Date())}</strong></div>
        </header>

        <div className={styles.notice}><strong>Données fictives :</strong> cet espace sert uniquement à présenter les fonctionnalités. Les modifications restent dans cette session et ne sont pas enregistrées dans une base de données.</div>

        <nav className={styles.tabs} aria-label="Navigation de démonstration">
          {([
            ["overview", "Vue d'ensemble"],
            ["products", "Produits & stocks"],
            ["sales", "Ventes"],
            ["expenses", "Dépenses"],
          ] as const).map(([key, label]) => <button key={key} className={tab === key ? styles.activeTab : ""} onClick={() => { setTab(key); setNotice(""); }}>{label}</button>)}
        </nav>

        {notice && <div className={styles.feedback} role="status">{notice}</div>}

        {tab === "overview" && <>
          <section className={styles.stats}>
            <article className={styles.statCard}><span>Ventes enregistrées · USD</span><strong>{money(totals.USD, "USD")}</strong><small>Montant fictif de la session</small></article>
            <article className={styles.statCard}><span>Ventes enregistrées · CDF</span><strong>{money(totals.CDF, "CDF")}</strong><small>Affiché séparément, sans conversion</small></article>
            <article className={styles.statCard}><span>Références produits</span><strong>{products.length}</strong><small>Produits actifs dans la démo</small></article>
            <article className={styles.statCard}><span>Alertes de stock</span><strong className={lowStock.length ? styles.warningNumber : ""}>{lowStock.length}</strong><small>Stock égal ou inférieur à 10</small></article>
          </section>

          <div className={styles.columns}>
            <section className={styles.panel}>
              <div className={styles.panelHeading}><div><p className={styles.eyebrow}>ACTIVITÉ RÉCENTE</p><h2>Dernières ventes</h2></div><button className={styles.textButton} onClick={() => setTab("sales")}>Voir tout →</button></div>
              <div className={styles.tableWrap}><table><thead><tr><th>Produit</th><th>Qté</th><th>Heure</th><th>Total</th></tr></thead><tbody>{sales.slice(0, 5).map((sale) => <tr key={sale.id}><td>{sale.productName}</td><td>{sale.quantity}</td><td>{sale.time}</td><td className={styles.amount}>{money(sale.total, sale.currency)}</td></tr>)}</tbody></table></div>
            </section>
            <section className={styles.panel}>
              <div className={styles.panelHeading}><div><p className={styles.eyebrow}>À SURVEILLER</p><h2>Stocks à réapprovisionner</h2></div></div>
              {lowStock.length ? <ul className={styles.stockAlerts}>{lowStock.map((p) => <li key={p.id}><span>{p.name}</span><strong>{p.stock} {p.unit}{p.stock > 1 ? "s" : ""}</strong></li>)}</ul> : <p className={styles.empty}>Aucune alerte de stock.</p>}
            </section>
          </div>
          <section className={styles.panel}>
            <div className={styles.panelHeading}><div><p className={styles.eyebrow}>ACTION RAPIDE</p><h2>Enregistrer une vente</h2></div></div>
            <SaleForm products={products} selectedProduct={selectedProduct} setSelectedProduct={setSelectedProduct} quantity={quantity} setQuantity={setQuantity} onSubmit={recordSale} />
          </section>
        </>}

        {tab === "products" && <section className={styles.panel}>
          <div className={styles.panelHeading}><div><p className={styles.eyebrow}>CATALOGUE</p><h2>Produits et niveaux de stock</h2><p className={styles.panelDescription}>Les quantités évoluent lorsqu'une vente est enregistrée.</p></div></div>
          <div className={styles.tableWrap}><table><thead><tr><th>Produit</th><th>Catégorie</th><th>Prix unitaire</th><th>Stock</th><th>État</th></tr></thead><tbody>{products.map((p) => <tr key={p.id}><td><strong>{p.name}</strong><small className={styles.cellSub}>{p.unit}</small></td><td>{p.category}</td><td className={styles.amount}>{money(p.price, p.currency)}</td><td>{p.stock}</td><td><span className={p.stock <= 10 ? styles.lowBadge : styles.okBadge}>{p.stock <= 10 ? "À réapprovisionner" : "Disponible"}</span></td></tr>)}</tbody></table></div>
        </section>}

        {tab === "sales" && <div className={styles.columns}>
          <section className={styles.panel}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>CAISSE</p><h2>Nouvelle vente</h2></div></div><SaleForm products={products} selectedProduct={selectedProduct} setSelectedProduct={setSelectedProduct} quantity={quantity} setQuantity={setQuantity} onSubmit={recordSale} /></section>
          <section className={styles.panel}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>HISTORIQUE</p><h2>Ventes de la session</h2></div></div><div className={styles.tableWrap}><table><thead><tr><th>Produit</th><th>Qté</th><th>Total</th></tr></thead><tbody>{sales.map((s) => <tr key={s.id}><td>{s.productName}<small className={styles.cellSub}>{s.time}</small></td><td>{s.quantity}</td><td className={styles.amount}>{money(s.total, s.currency)}</td></tr>)}</tbody></table></div></section>
        </div>}

        {tab === "expenses" && <div className={styles.columns}>
          <section className={styles.panel}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>SORTIES D'ARGENT</p><h2>Ajouter une dépense</h2></div></div><div className={styles.formGrid}><label>Libellé<input value={expenseLabel} onChange={(e) => setExpenseLabel(e.target.value)} placeholder="Ex. : transport, électricité" /></label><label>Montant<input type="number" min="0.01" step="0.01" value={expenseAmount} onChange={(e) => setExpenseAmount(e.target.value)} placeholder="0,00" /></label><label>Devise<select value={expenseCurrency} onChange={(e) => setExpenseCurrency(e.target.value as Currency)}><option value="USD">USD</option><option value="CDF">CDF</option></select></label><button className={styles.primaryButton} onClick={recordExpense}>Ajouter la dépense</button></div></section>
          <section className={styles.panel}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>HISTORIQUE</p><h2>Dépenses de la session</h2></div></div><div className={styles.tableWrap}><table><thead><tr><th>Libellé</th><th>Montant</th></tr></thead><tbody>{expenses.map((e) => <tr key={e.id}><td>{e.label}</td><td className={styles.amount}>{money(e.amount, e.currency)}</td></tr>)}</tbody></table></div></section>
        </div>}

        <footer className={styles.footer}><span>© DORÉXIA UNIVORA™ · UNIVORA BUSINESS</span><span>Version de démonstration · Non destinée à la production</span></footer>
      </div>
    </main>
  );
}

function SaleForm({ products, selectedProduct, setSelectedProduct, quantity, setQuantity, onSubmit }: {
  products: Product[];
  selectedProduct: string;
  setSelectedProduct: (value: string) => void;
  quantity: string;
  setQuantity: (value: string) => void;
  onSubmit: () => void;
}) {
  const current = products.find((p) => p.id === Number(selectedProduct));
  return <div className={styles.saleForm}>
    <label>Produit<select value={selectedProduct} onChange={(e) => setSelectedProduct(e.target.value)}>{products.map((p) => <option key={p.id} value={p.id}>{p.name} · {money(p.price, p.currency)} · Stock : {p.stock}</option>)}</select></label>
    <label>Quantité<input type="number" min="1" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} /></label>
    <div className={styles.saleTotal}><span>Total estimé</span><strong>{current ? money(current.price * Math.max(0, Number(quantity) || 0), current.currency) : "—"}</strong></div>
    <button className={styles.primaryButton} onClick={onSubmit}>Enregistrer la vente</button>
  </div>;
}
