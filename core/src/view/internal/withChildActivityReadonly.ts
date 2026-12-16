// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import type { FormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";

/**
 * Returns `props` with a cloned `renderOptions` forcing `state.ui.readonly` to `true`, never mutating the input and never writing `false`.
 * @internal
 */
export function withChildActivityReadonly(
	props: FormModelMap.FormModelComponentProps<FormModel.Screen>
): FormModelMap.FormModelComponentProps<FormModel.Screen> {
	const { renderOptions } = props.config;

	if (renderOptions.state.ui.readonly) {
		return props;
	}

	return {
		...props,
		config: {
			...props.config,
			renderOptions: {
				...renderOptions,
				state: {
					...renderOptions.state,
					ui: { ...renderOptions.state.ui, readonly: true }
				}
			}
		}
	};
}
