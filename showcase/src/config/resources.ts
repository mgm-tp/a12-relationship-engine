// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import {
	initializeKeys,
	type LocalizationTree,
	type LocalizationTreeMap
} from "@com.mgmtp.a12.utils/utils-localization";

const enResourceTree = {
	application: {
		title: "Relationship Engine Showcase",
		menu: {
			dataHandling: "Data Handling",
			relationships: "Relationships",
			overview: {
				label: "Overview",
				bundle: "Bundle",
				infiniteBundle: "Infinite Bundle"
			},
			form: {
				label: "Form",
				product: "Product",
				brand: "Brand",
				bundle: "Bundle",
				category: "Category"
			},
			standalone: "Standalone",
			scdm: {
				label: "Simple CDM",
				contract: "Contract - Custom Sorting",
				address: "Address",
				claim: "Claim",
				coverage: "Coverage",
				businessPartner: "Business Partner",
				businessPartnerCdm: "Business Partner CDM",
				contractCdm: "Contract CDM",
				personCdm: "Person CDM",
				teamMemberCdm: "Team Member CDM"
			},
			crud: {
				label: "CRUD",
				overview: "Overview",
				form: "CRUD (new form)"
			},
			customization: {
				label: "Customization",
				cdm: "Customization (CDM)",
				ncdm: "Customization (Non-CDM)",
				parentField: "Parent field reload (manual)"
			}
		}
	},
	server: {
		connection: {
			failed: "Bad server connection!"
		}
	},
	warning: "Warning",
	showcase: {
		error: {
			server: {
				title: "Error",
				message: "Something went wrong!",
				link_validation: {
					description: "$message$"
				}
			}
		}
	}
};

const deResourceTree: LocalizationTree = {
	application: {
		menu: {
			dataHandling: "Datenverarbeitung",
			relationships: "Relationships",
			overview: {
				label: "Übersicht",
				bundle: "Bundle",
				infiniteBundle: "Infinite Bundle"
			},
			form: {
				label: "Form",
				product: "Produkt",
				brand: "Marke",
				bundle: "Paket",
				category: "Kategorie"
			},
			standalone: "Standalone",
			scdm: {
				label: "Simple CDM",
				contract: "Vertrag - Custom Sorting",
				address: "Adresse",
				claim: "Anspruch",
				coverage: "Deckung",
				businessPartner: "Geschäftspartner",
				businessPartnerCdm: "Geschäftspartner CDM",
				contractCdm: "Vertrag CDM",
				personCdm: "Person CDM",
				teamMemberCdm: "Teammitglied CDM"
			},
			crud: {
				label: "CRUD",
				overview: "Übersicht",
				form: "CRUD (neues Formular)"
			},
			customization: {
				label: "Anpassung",
				cdm: "Anpassung (CDM)",
				ncdm: "Anpassung (Non-CDM)",
				parentField: "Übergeordnetes Feld neu laden (manuell)"
			}
		}
	},
	showcase: {
		error: {
			server: {
				title: "Fehler"
			}
		}
	}
};

export const SHOWCASE_RESOURCES: LocalizationTreeMap = { en: enResourceTree, de: deResourceTree };

const SHOWCASE_RESOURCE_KEYS = structuredClone(enResourceTree);

initializeKeys(SHOWCASE_RESOURCE_KEYS);
