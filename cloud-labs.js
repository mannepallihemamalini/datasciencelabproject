const CLOUD_CONTENT_KEY = "ds_library_cloud_computing_content_v1";
const CLOUD_CONTENT_TYPES = {
    modules: "Module",
    experiments: "Experiment",
    tools: "Tool",
    resources: "Resource"
};
let cloudContent = {
    modules: [],
    experiments: [],
    tools: [],
    resources: []
};

function openCloudItemModal(type, itemId = "") {
    if (!Object.prototype.hasOwnProperty.call(CLOUD_CONTENT_TYPES, type)) {
        return;
    }

    const item = itemId
        ? cloudContent[type].find((entry) => entry.id === itemId)
        : null;
    if (itemId && !item) {
        showToast("That Cloud Computing item could not be found.");
        return;
    }

    document.getElementById("cloudItemType").value = type;
    document.getElementById("cloudItemEditId").value = itemId;
    document.getElementById("cloudItemModalTitle").textContent =
        `${item ? "Edit" : "Add"} Cloud Computing ${CLOUD_CONTENT_TYPES[type]}`;
    document.getElementById("cloudItemModalDescription").textContent =
        `Enter the details for your ${CLOUD_CONTENT_TYPES[type].toLowerCase()}.`;
    document.getElementById("cloudItemTitle").value = item ? item.title : "";
    document.getElementById("cloudItemDescription").value =
        item ? item.description || "" : "";
    document.getElementById("cloudItemDetails").value = item ? item.details || "" : "";
    document.getElementById("cloudItemUrl").value = item ? item.url || "" : "";
    document.getElementById("cloudItemModal").hidden = false;
    document.getElementById("cloudItemTitle").focus();
}

function closeCloudItemModal() {
    document.getElementById("cloudItemModal").hidden = true;
}

async function saveCloudItem(event) {
    event.preventDefault();

    const type = document.getElementById("cloudItemType").value;
    const itemId = document.getElementById("cloudItemEditId").value;
    if (!Object.prototype.hasOwnProperty.call(CLOUD_CONTENT_TYPES, type)) {
        showToast("Choose a valid Cloud Computing section.");
        return;
    }

    const title = document.getElementById("cloudItemTitle").value.trim();
    const description = document.getElementById("cloudItemDescription").value.trim();
    const details = document.getElementById("cloudItemDetails").value.trim();
    const url = document.getElementById("cloudItemUrl").value.trim();
    if (!title) {
        showToast("Please enter a title.");
        return;
    }
    if (url) {
        try {
            const parsedUrl = new URL(url);
            if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
                throw new Error("Only web links are supported.");
            }
        } catch (error) {
            showToast("Enter a valid http or https link.");
            return;
        }
    }

    const existing = cloudContent[type].find((item) => item.id === itemId);
    if (itemId && !existing) {
        showToast("That Cloud Computing item could not be found.");
        return;
    }

    const savedItem = {
        ...(existing || {}),
        id: existing ? existing.id : createId(),
        title,
        description,
        details,
        url
    };
    const nextItems = existing
        ? cloudContent[type].map((item) => item.id === itemId ? savedItem : item)
        : [...cloudContent[type], savedItem];
    const nextContent = { ...cloudContent, [type]: nextItems };
    if (!(await saveData(CLOUD_CONTENT_KEY, nextContent))) {
        return;
    }

    cloudContent = nextContent;
    renderCloudItems(type);
    closeCloudItemModal();
    showToast(`${CLOUD_CONTENT_TYPES[type]} ${existing ? "updated" : "added"} successfully.`);
}

async function deleteCloudItem(type, itemId) {
    if (!Object.prototype.hasOwnProperty.call(CLOUD_CONTENT_TYPES, type)) {
        return;
    }
    const item = cloudContent[type].find((entry) => entry.id === itemId);
    if (!item || !window.confirm(`Delete "${item.title}"?`)) {
        return;
    }

    const nextItems = cloudContent[type].filter((entry) => entry.id !== itemId);
    const nextContent = { ...cloudContent, [type]: nextItems };
    if (!(await saveData(CLOUD_CONTENT_KEY, nextContent))) {
        return;
    }

    cloudContent = nextContent;
    renderCloudItems(type);
    showToast(`${CLOUD_CONTENT_TYPES[type]} deleted.`);
}

function renderCloudItems(type) {
    const prefix = `cloud${type[0].toUpperCase()}${type.slice(1)}`;
    const list = document.getElementById(`${prefix}List`);
    const empty = document.getElementById(`${prefix}Empty`);
    if (!list || !empty) {
        return;
    }

    list.replaceChildren();
    empty.hidden = cloudContent[type].length > 0;
    cloudContent[type].forEach((item, index) => {
        const card = document.createElement(type === "modules" ? "div" : "article");
        card.className = type === "modules" ? "module-card" : "resource-card";

        if (type === "modules") {
            const number = document.createElement("div");
            number.className = "module-number";
            number.textContent = `MODULE ${index + 1}`;
            card.appendChild(number);
        }

        const title = document.createElement("h3");
        title.textContent = item.title;
        card.appendChild(title);

        if (item.description) {
            const description = document.createElement("p");
            description.textContent = item.description;
            card.appendChild(description);
        }
        if (item.details) {
            const details = document.createElement("p");
            details.textContent = item.details;
            card.appendChild(details);
        }
        if (item.url) {
            const link = document.createElement("a");
            link.href = item.url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "Open link ↗";
            card.appendChild(link);
        }

        const actions = document.createElement("div");
        actions.className = type === "modules" ? "module-actions" : "cloud-item-actions";
        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "secondary-btn";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => openCloudItemModal(type, item.id));

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteCloudItem(type, item.id));
        actions.append(editButton, deleteButton);
        card.appendChild(actions);
        list.appendChild(card);
    });
}

document.addEventListener("DOMContentLoaded", async () => {
    const storedContent = await loadData(CLOUD_CONTENT_KEY, cloudContent);
    if (storedContent && typeof storedContent === "object") {
        Object.keys(CLOUD_CONTENT_TYPES).forEach((type) => {
            cloudContent[type] = Array.isArray(storedContent[type])
                ? storedContent[type]
                : [];
        });
    }

    Object.keys(CLOUD_CONTENT_TYPES).forEach(renderCloudItems);
});
