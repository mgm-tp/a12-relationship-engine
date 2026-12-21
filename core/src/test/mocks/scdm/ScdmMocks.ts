// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

export const contractMocks = [
	{
		id: "Contract-document/24",
		modelId: "Contract-document",
		contract: {
			type: "Type 1"
		}
	},
	{
		id: "Contract-document/0815",
		modelId: "Contract-document",
		contract: {
			type: "Type 2 (shallow)"
		}
	}
];

export const addressMocks = [
	{
		id: "Address-document/24",
		modelId: "Address-document",
		address: {
			country: "Germany",
			city: "Berlin",
			street: "Torstraße",
			number: "164"
		}
	},
	{
		id: "Address-document/25",
		modelId: "Address-document",
		address: {
			country: "Germany",
			city: "München",
			street: "Taunusstraße",
			number: "23"
		}
	}
];

export const businessPartnerMocks = [
	{
		id: "BusinessPartner-document/24",
		modelId: "NaturalPerson-document",
		businessPartner: {
			id: "1",
			name: "Dagobert Duck",
			firstName: "Dagobert",
			lastName: "Duck",
			notes: [{ day: new Date(), note: "Important" }]
		}
	},
	{
		id: "BusinessPartner-document/25",
		modelId: "NaturalPerson-document",
		businessPartner: {
			id: "2",
			name: "Mac Moneysac",
			firstName: "Mac",
			lastName: "Moneysac",
			notes: [{ day: new Date(), note: "Not Important" }]
		}
	},
	{
		id: "BusinessPartner-document/26",
		modelId: "LegalEntity-document",
		businessPartner: {
			register: 1337,
			id: "3",
			name: "Google LLC",
			notes: [{ day: new Date(), note: "Important" }]
		}
	},
	{
		id: "BusinessPartner-document/27",
		modelId: "LegalEntity-document",
		businessPartner: {
			register: 1338,
			id: "4",
			name: "Facebook Inc.",
			notes: [{ day: new Date(), note: "Not Important" }]
		}
	}
];
