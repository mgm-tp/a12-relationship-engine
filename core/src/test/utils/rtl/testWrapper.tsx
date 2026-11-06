/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

import type { PropsWithChildren } from "react";
import { Provider } from "react-redux";

import type { MockStore } from "redux-mock-store";
import { ThemeProvider, StyleSheetManager } from "styled-components";

import {
	type Locale,
	defaultDataFormats,
	defaultValueConversion,
	defaultLocalizerFactory
} from "@com.mgmtp.a12.utils/utils-localization";
import { LocalizerContext, type LocalizerContextProps } from "@com.mgmtp.a12.utils/utils-localization-react";
import {
	SizeContext,
	GlobalStyles,
	defaultTheme,
	useWindowSize,
	shouldForwardProp,
	type SizeContextProps
} from "@com.mgmtp.a12.widgets/widgets-core";

import { createGeneralStore } from "../../mocks/store/store.js";

export function TestWrapper(props: PropsWithChildren & { store?: MockStore<object> }): React.ReactNode {
	const store = props.store ?? createGeneralStore();

	return (
		<Provider store={store}>
			<TestInnerWrapper>{props.children}</TestInnerWrapper>
		</Provider>
	);
}

function TestInnerWrapper(props: PropsWithChildren) {
	const windowSize = useWindowSize();
	const sizeContextValue: SizeContextProps = { currentSize: windowSize.breakPoint.size };

	const locale: Locale = { language: "en", country: "US" };
	const dataFormats = defaultDataFormats(locale);
	const conversion = defaultValueConversion(dataFormats);
	const localizerContextValue: LocalizerContextProps = {
		locale,
		dataFormats,
		conversion,
		localizer: defaultLocalizerFactory({
			locale,
			conversion,
			dataFormats
		})
	};

	return (
		<SizeContext.Provider value={sizeContextValue}>
			<StyleSheetManager shouldForwardProp={shouldForwardProp}>
				<ThemeProvider theme={defaultTheme}>
					<GlobalStyles />
					<LocalizerContext.Provider value={localizerContextValue}>{props.children}</LocalizerContext.Provider>
				</ThemeProvider>
			</StyleSheetManager>
		</SizeContext.Provider>
	);
}
