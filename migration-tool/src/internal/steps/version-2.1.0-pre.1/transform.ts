// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com
import type * as OldModel from "../version-2.0.0/relationship-ui-model.js";

import type * as NewModel from "./relationship-ui-model.js";

export default function transform(oldModel: OldModel.RelationshipUiModel): NewModel.RelationshipUiModel {
	const { content } = oldModel;
	const { buttons, ...component } = content.component;

	return {
		...oldModel,
		content: {
			...content,
			component: buttons ? { ...component, buttons: buttons.map(dropNamelessIcon) } : component
		}
	};
}

function dropNamelessIcon(
	button: OldModel.RelationshipUiModel.ButtonElement
): NewModel.RelationshipUiModel.ButtonElement {
	const { icon, ...rest } = button;

	// The 2.0.0-alpha.2 and 2.0.0 schemas accept an icon without a name, although the type requires one.
	return icon && icon.name === undefined ? rest : button;
}
