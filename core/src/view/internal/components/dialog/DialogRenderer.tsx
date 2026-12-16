// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import * as React from "react";
import { useSelector } from "react-redux";

import { Dialog } from "../../../../store/index.js";
import { UiStateSelectors } from "../../../../store/index.js";

import { EditDualPaneDialog } from "./EditDualPaneDialog.js";
import { VariantSelectionDialog } from "./VariantSelectionDialog.js";

export namespace DialogRenderer {
	export interface Props {
		readonly activityId: string;
	}
}

/**
 * Renders the appropriate dialog based on the current dialog state.
 * Similar pattern to tree-engine's DialogsRenderer component.
 */
export const DialogRenderer: React.FC<DialogRenderer.Props> = React.memo(function DialogRenderer({ activityId }) {
	const dialogState = useSelector(UiStateSelectors.dialog(activityId));

	if (!dialogState) {
		return null;
	}

	if (Dialog.VariantSelection.isAssignableFrom(dialogState)) {
		return <VariantSelectionDialog dialogState={dialogState} />;
	}

	if (Dialog.Edit.isAssignableFrom(dialogState)) {
		return <EditDualPaneDialog dialog={dialogState} />;
	}

	return null;
});
