// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

const linkDocumentMocks: { [relationship: string]: object | undefined } = {
	ProductBrand: {
		id: "ProductBrand_AdditionalFieldsModel/1",
		modelId: "ProductBrand_AdditionalFieldsModel",
		AdditionalFields: {
			manufacturingSite: "Germany"
		}
	},
	ProductBundle: {
		id: "ProductBundle_AdditionalFieldsModel/1",
		modelId: "ProductBundle_AdditionalFieldsModel",
		AdditionalFields: {
			quantity: 42
		}
	}
};

export function getLinkDocument(relationship: string): object | undefined {
	return linkDocumentMocks[relationship];
}
