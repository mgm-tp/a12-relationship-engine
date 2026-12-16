// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { CRUD_RESOURCE_KEYS } from "@com.mgmtp.a12.crud/crud-core";
import type { LocalizationTreeMap } from "@com.mgmtp.a12.utils/utils-localization";

const de_DE: typeof CRUD_RESOURCE_KEYS = {
	crud: {
		variant: {
			selection: {
				title: "Bitte Variante auswählen",
				"variant-label": ""
			}
		},
		error: {
			unexpected: {
				title: "Speichern fehlgeschlagen",
				description: "Die Daten konnten aufgrund eines unerwarteten Fehlers nicht gespeichert werden.",
				detail: ""
			}
		}
	}
};

const en_US: typeof CRUD_RESOURCE_KEYS = {
	crud: {
		variant: {
			selection: {
				title: "Please select variant",
				"variant-label": ""
			}
		},
		error: {
			unexpected: {
				title: "Saving failed",
				description: "The data could not be saved because an unexpected error occurred.",
				detail: ""
			}
		}
	}
};

export const DEFAULT_TRANSLATIONS: LocalizationTreeMap = { de: de_DE, en: en_US };
