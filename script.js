const apiUrl = "http://localhost:5282";

document.addEventListener("DOMContentLoaded", () => {
    loadMaterials();
    loadProducts();
    loadFixedCosts();
    loadDifficulty();
    loadMaterialEdit();
});

function loadMaterials() {
    fetch(apiUrl + "/coefficient/material")
        .then(res => {
            if (!res.ok) {
                throw new Error("HTTP hata: " + res.status);
            }
            return res.json();
        })
        .then(response => {
            const select = document.getElementById("material");
            select.innerHTML = "";

            response.data.forEach(item => {
                const option = document.createElement("option");
                option.value = item.id;
                option.textContent = item.name;
                select.appendChild(option);
            });
        })
        .catch(err => {
            console.error("Malzeme yüklenemedi:", err);
        });
}


// Product Add
function addProduct() {
    const productDTO = {
        CustomerName: document.getElementById("customerName").value,
        Weight: Number(document.getElementById("weight").value),
        PrintingTime: Number(document.getElementById("printTime").value),
        MaterialCoefficientId: document.getElementById("material").value,
        Description: document.getElementById("description").value,
        PrintingDate: document.getElementById("printDate").value
    };

    fetch(apiUrl + "/product", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(productDTO)
    })
    .then(res => res.json())
    .then(() => alert("Ürün başarıyla eklendi"))
    .catch(err => console.error("Product hata:", err));
}

// Calculate Cost
function calculateCost() {
    const calculateCostDTO = {
        Weight: Number(document.getElementById("weight").value),
        PrintingTime: Number(document.getElementById("printTime").value),
        MaterialCoefficientId: document.getElementById("material").value
    };

    fetch(apiUrl + "/calculatecost", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(calculateCostDTO)
    })
    .then(res => res.json())
    .then(result => {
        renderCostResult(result.data);
    })
    .catch(err => console.error("Cost hata:", err));
}

function renderCostResult(data) {
    document.getElementById("filamentCost").innerText = data.filamentCost + " ₺";
    document.getElementById("electricityCost").innerText = data.electricityCost + " ₺";
    document.getElementById("mainSalesFee").innerText = data.mainSalesFee + " ₺";
    document.getElementById("totalCost").innerText = data.totalCost + " ₺";
    document.getElementById("salePrice").innerText = data.salePrice + " ₺";
    document.getElementById("profit").innerText = data.profit + " ₺";
}

// Product List and Delete
class TableRow {
    constructor(data) {
        this.element = document.createElement("tr");

        const selectTd = document.createElement("td");
        this.checkbox = document.createElement("input");
        this.checkbox.type = "checkbox";
        this.checkbox.className = "row-select";
        this.checkbox.dataset.id = data.id;
        selectTd.appendChild(this.checkbox);
        this.element.appendChild(selectTd);

        const columns = [
            data.customerName,
            data.weight,
            data.printingTime,
            data.description,
            data.difficultyCoefficient?.name,
            data.materialCoefficient?.name,
            data.printingDate,
            data.filamentCost,
            data.electricityCost,
            data.totalCost,
            data.mainSalesFee,
            data.salePrice,
            data.profit
        ];

        for (let i = 0; i < columns.length; i++) {
            const td = document.createElement("td");
            td.textContent = columns[i] ?? "";
            this.element.appendChild(td);
        }
    }
}


function loadProducts() {
    fetch(apiUrl + "/product")
        .then(res => {
            if (!res.ok) {
                throw new Error("HTTP hata: " + res.status);
            }
            return res.json();
        })
        .then(response => {

            const tbody = document.querySelector("#productsTable tbody");
            tbody.innerHTML = "";

            response.data.forEach(item => {
                const row = new TableRow(item);
                row.value = item.id;
                tbody.appendChild(row.element);
            });

        })
        .catch(err => {
            console.error("Ürünler yüklenemedi:", err);
        });
}

async function deleteSelectedProducts() {
    const selected = document.querySelectorAll(".row-select:checked");

    if (selected.length === 0) {
        alert("Silinecek ürün seçilmedi");
        return;
    }

    if (!confirm("Seçili ürünler silinsin mi?")) return;

    for (const cb of selected) {
        const id = cb.dataset.id;

        await fetch(apiUrl + "/product/" + id, {
            method: "DELETE"
        });
    }

    alert("Seçili ürünler silindi");
    loadProducts();
}


// FixedCost
async function updateFixedCosts() {

    const fields = [
        "FilamentCostPerKg",
        "HourlyKwConsumption",
        "KwhPrice",
        "HourlyPrintingFee",
        "HourlyPrintingMultiplier",
        "SetupFee",
        "ProfitRate",
        "CostPerGram"
    ];

    const filled = fields.filter(name => {
        const v = document.getElementById(name).value.trim();
        return v !== "";
    });

    if (filled.length === 0) {
        alert("Güncellenecek değer girilmedi");
        return;
    }

    const ok = confirm(`${filled.length} adet değer güncellenecek. Devam edilsin mi?`);
    if (!ok) return;

    for (const name of filled) {

        const input = document.getElementById(name);
        const value = input.value.trim();

        const getRes = await fetch(apiUrl + "/fixedcosts/" + name);
        const getJson = await getRes.json();

        const fixedCost = getJson.data;
        if (!fixedCost) continue;

        await fetch(apiUrl + "/fixedcosts", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                id: fixedCost.id,
                name: fixedCost.name,
                cost: Number(value)
            })
        });
    }

    alert("Seçili FixedCost değerleri güncellendi");
}

async function loadFixedCosts() {

    const fields = [
        "FilamentCostPerKg",
        "HourlyKwConsumption",
        "KwhPrice",
        "HourlyPrintingFee",
        "HourlyPrintingMultiplier",
        "SetupFee",
        "ProfitRate",
        "CostPerGram"
    ];

    for (const name of fields) {

        const res = await fetch(apiUrl + "/fixedcosts/" + name);
        const json = await res.json();

        if (!json.data) continue;

        document.getElementById("val_" + name).innerText = json.data.cost;
    }
}

// Export Excel
async function exportProductsToExcel() {

    try {
        const res = await fetch(apiUrl + "/product");
        const json = await res.json();

        if (!json.data || json.data.length === 0) {
            alert("Excel için veri bulunamadı");
            return;
        }

        const products = json.data;

        // Excel'e yazılacak sade veri
        const rows = products.map(p => ({
            "Müşteri Adı": p.customerName,
            "Ağırlık": p.weight,
            "Baskı Süresi (dk)": p.printingTime,
            "Açıklama": p.description,
            "Zorluk": p.difficultyCoefficient?.name ?? "",
            "Malzeme": p.materialCoefficient?.name ?? "",
            "Basım Tarihi": p.printingDate,
            "Filament Maliyeti": p.filamentCost,
            "Elektrik Maliyeti": p.electricityCost,
            "Toplam Maliyet": p.totalCost,
            "Ana Satış Ücreti": p.mainSalesFee,
            "Satış Fiyatı": p.salePrice,
            "Kâr": p.profit
        }));

        const worksheet = XLSX.utils.json_to_sheet(rows);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Ürünler");

        XLSX.writeFile(workbook, "Modeline_Urunler.xlsx");

    } catch (err) {
        console.error(err);
        alert("Excel oluşturulamadı");
    }
}

async function loadDifficulty() {

    const res = await fetch(apiUrl + "/coefficient/difficulty");
    const json = await res.json();

    const tbody = document.querySelector("#difficultyTable tbody");
    tbody.innerHTML = "";

    json.data.forEach(d => {

        const tr = document.createElement("tr");

        tr.innerHTML = `
            <td class="name">${d.name}</td>

            <td class="coef value-box" data-val="${d.coefficient}">${d.coefficient}</td>
            <td class="limit value-box" data-val="${d.lowerLimit}">${d.lowerLimit}</td>

            <td><input type="number" step="0.01" class="newCoef"></td>
            <td><input type="number" step="0.01" class="newLimit"></td>
        `;


        tr.dataset.id = d.id;
        tbody.appendChild(tr);
    });
}



async function loadMaterialEdit() {

    const res = await fetch(apiUrl + "/coefficient/material");
    const json = await res.json();

    const tbody = document.querySelector("#materialTableEdit tbody");
    tbody.innerHTML = "";

    json.data.forEach(m => {

        const tr = document.createElement("tr");

        tr.innerHTML = `
            <td class="name">${m.name}</td>

            <td class="coef value-box" data-val="${m.coefficient}">${m.coefficient}</td>

            <td><input type="number" step="0.01" class="newCoef"></td>
        `;


        tr.dataset.id = m.id;
        tr.dataset.active = m.isActive; // backend DTO zorunlu
        tbody.appendChild(tr);
    });
}


async function updateDifficulty() {

    const rows = document.querySelectorAll("#difficultyTable tbody tr");
    let count = 0;

    for (const row of rows) {

        const id = row.dataset.id;
        const name = row.querySelector(".name").innerText;

        const oldCoef = Number(row.querySelector(".coef").innerText);
        const oldLimit = Number(row.querySelector(".limit").innerText);

        const newCoefInput = row.querySelector(".newCoef").value;
        const newLimitInput = row.querySelector(".newLimit").value;

        const coef = newCoefInput !== "" ? Number(newCoefInput) : oldCoef;
        const limit = newLimitInput !== "" ? Number(newLimitInput) : oldLimit;

        if (coef === oldCoef && limit === oldLimit) continue;

        await fetch(apiUrl + "/coefficient/difficulty", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                id: id,
                name: name,
                coefficient: coef,
                lowerLimit: limit
            })
        });

        count++;
    }

    alert(count + " adet zorluk katsayısı güncellendi");
    loadDifficulty();
}


async function updateMaterials() {

    const rows = document.querySelectorAll("#materialTableEdit tbody tr");
    let count = 0;

    for (const row of rows) {

        const id = row.dataset.id;
        const name = row.querySelector(".name").innerText;

        const oldCoef = Number(row.querySelector(".coef").innerText);
        const coefInput = row.querySelector(".newCoef").value;

        const coef = coefInput !== "" ? Number(coefInput) : oldCoef;
        if (coef === oldCoef) continue;

        const isActive = row.dataset.active === "true"; // DTO zorunlu

        await fetch(apiUrl + "/coefficient/material", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                id: id,
                name: name,
                coefficient: coef,
                isActive: isActive
            })
        });

        count++;
    }

    alert(count + " adet malzeme katsayısı güncellendi");
    loadMaterialEdit();
}


