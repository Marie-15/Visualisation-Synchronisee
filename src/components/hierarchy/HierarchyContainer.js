import './Hierarchy.css'
import { useEffect, useRef } from 'react';
import {useSelector, useDispatch} from 'react-redux'

import HierarchyD3 from './Hierarchy-d3';
import { setHoveredItem, setSelectedItems } from '../../redux/ItemInteractionSlice';

function HierarchyContainer({layoutType}){
    const visData = useSelector(state =>state.dataSet)
    const selectedItems = useSelector(state => state.itemInteraction.selectedItems);
    const hoveredItem = useSelector(state => state.itemInteraction.hoveredItem);
    const dispatch = useDispatch();

    const divContainerRef=useRef(null);
    const hierarchyD3Ref = useRef(null)

    const getChartSize = function(){
        let width;
        let height;
        if(divContainerRef.current!==undefined){
            width=divContainerRef.current.offsetWidth;
            height=divContainerRef.current.offsetHeight;
        }
        return {width:width,height:height};
    }

    useEffect(()=>{
        const hierarchyD3 = new HierarchyD3(divContainerRef.current);
        hierarchyD3.create({size:getChartSize()});
        hierarchyD3Ref.current = hierarchyD3;
        return ()=>{
            const localHierarchyD3 = hierarchyD3Ref.current;
            localHierarchyD3.clear()
        }
    },[]);

    useEffect(()=>{
        const hierarchyD3 = hierarchyD3Ref.current;
        if(!hierarchyD3){
            return;
        }

        const handleOnNodeClick = function(payload){
            if(payload.type === 'leaf'){
                const itemData = payload.item;
                const hasItem = selectedItems.some(item => item.index === itemData.index);
                if(hasItem){
                    dispatch(setSelectedItems(selectedItems.filter(item => item.index !== itemData.index)));
                }else{
                    dispatch(setSelectedItems([...selectedItems, itemData]));
                }
                return;
            }
            if(payload.type === 'state'){
                dispatch(setSelectedItems(payload.items));
            }
        }

        const handleOnNodeMouseEnter = function(payload){
            if(payload.type === 'leaf'){
                dispatch(setHoveredItem(payload.item));
            }
        }

        const handleOnNodeMouseLeave = function(){
            dispatch(setHoveredItem(null));
        }

        const controllerMethods={
            handleOnNodeClick,
            handleOnNodeMouseEnter,
            handleOnNodeMouseLeave
        }

        hierarchyD3.renderHierarchy(visData, layoutType, controllerMethods);
    },[visData,dispatch,layoutType,selectedItems]);

    useEffect(() => {
        const hierarchyD3 = hierarchyD3Ref.current;
        if(hierarchyD3){
            hierarchyD3.highlightSelectedItems(selectedItems);
        }
    }, [selectedItems]);

    useEffect(() => {
        const hierarchyD3 = hierarchyD3Ref.current;
        if(hierarchyD3){
            hierarchyD3.highlightHoveredItem(hoveredItem);
        }
    }, [hoveredItem]);

    return(
        <div className="col2 viewContainer">
            <div className="viewTitle">Hierarchical view ({layoutType})</div>
            <div ref={divContainerRef} className="hierarchyDivContainer">
            </div>
        </div>
    )
}

export default HierarchyContainer;
