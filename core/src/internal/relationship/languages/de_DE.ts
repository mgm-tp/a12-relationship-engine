// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import { type RESOURCE_KEYS } from "./keys.js";

/**
 * @internal
 */
export const de_DE: typeof RESOURCE_KEYS = {
	extension: {
		relationship: {
			component: {
				"progress-indicator": {
					loading: "Wird geladen"
				},
				"dual-pane": {
					"selected-items": "Ausgewählte Elemente",
					"available-items": "Verfügbare Elemente",
					"candidates-empty": "Keine Elemente zum Auswählen verfügbar.",
					"links-empty": "Leere Auswahl."
				},
				"drop-down": {
					"edit-link": "Weitere Eigenschaften",
					"result-count": "$resultCount$ von $totalCount$",
					"min-search-length": "Mindestens $count$ Zeichen eingeben"
				},
				"table-list": {
					edit: "Bearbeiten",
					"edit-dialog": {
						title: "Beziehung bearbeiten",
						close: "OK",
						cancel: "Abbrechen",
						veto: {
							title: "Ungespeicherte Änderungen!",
							message: "Wollen Sie wirklich beenden? Der Dialog enthält ungespeicherte Änderungen.",
							buttonDiscard: "Änderungen verwerfen",
							buttonAbort: "Zurück"
						}
					},
					add: "Hinzufügen"
				}
			}
		}
	}
};
