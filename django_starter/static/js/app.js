document.addEventListener("DOMContentLoaded", () => {
  const inputs = Array.from(document.querySelectorAll(".qty-input"));
  const statusEl = document.getElementById("moq-status");
  const moq = Number(document.getElementById("moq-value")?.textContent || 10);

  function updateTotal() {
    const total = inputs.reduce((sum, el) => sum + Math.max(0, Number(el.value || 0)), 0);
    if (!statusEl) return;
    if (total < moq) {
      statusEl.textContent = `মোট: ${total} পিস (সর্বনিম্ন ${moq} পিস প্রয়োজন)`;
      statusEl.style.color = "#dc2626";
    } else {
      statusEl.textContent = `মোট: ${total} পিস — অর্ডার করার জন্য প্রস্তুত`;
      statusEl.style.color = "#046a4e";
    }
  }

  inputs.forEach((el) => el.addEventListener("input", updateTotal));
  updateTotal();
});
