// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

export const documents = [
	{
		id: "Bundle-document/27",
		modelId: "Bundle-document",
		Properties: {
			name: "Runner starter?",
			price: 150,
			bundleDescription: "For beginner runners"
		}
	},
	{
		id: "Bundle-document/23",
		modelId: "Bundle-document",
		Properties: {
			name: "Running shoes",
			price: 110,
			bundleDescription: "Shoes and socks for runners"
		}
	},
	{
		id: "Bundle-document/18",
		modelId: "Bundle-document",
		Properties: {
			name: "Food for printer",
			price: 70,
			bundleDescription: "Toner and paper bundle"
		}
	}
].map((json) => ({ ...json, modelId: "Bundle-document" }));
