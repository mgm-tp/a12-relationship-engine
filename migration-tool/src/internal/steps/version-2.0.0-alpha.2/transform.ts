// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type * as OldModel from "../version-2.0.0-alpha.1/relationship-ui-model.js";

import type * as NewModel from "./relationship-ui-model.js";

export default function transform(oldModel: OldModel.RelationshipUiModel): NewModel.RelationshipUiModel {
	const { header, content } = oldModel;
	const { label, ...restContent } = content;

	return {
		header: {
			...header,
			labels: label ?? header.labels
		},
		content: restContent
	};
}
