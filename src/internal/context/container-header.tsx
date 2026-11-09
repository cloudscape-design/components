// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { createContext, useContext } from 'react';

interface ContainerHeaderContextProps {
  isInContainer: boolean;
  isAccentuated: boolean;
}

const ContainerHeaderContext = createContext<ContainerHeaderContextProps>({
  isInContainer: false,
  isAccentuated: false,
});
export const ContainerHeaderContextProvider = ({
  isAccentuated,
  children,
}: {
  isAccentuated: boolean;
  children?: React.ReactNode;
}) => {
  return (
    <ContainerHeaderContext.Provider value={{ isInContainer: true, isAccentuated }}>
      {children}
    </ContainerHeaderContext.Provider>
  );
};
export const useContainerHeader = () => useContext(ContainerHeaderContext);
